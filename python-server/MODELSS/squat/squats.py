import cv2
import os
from ultralytics import solutions

# --- Configuration ---
VIDEO_INPUT_PATH = "/content/SQUATS--DEMO.mp4"
VIDEO_OUTPUT_PATH = "Squats_output.mp4"
# NOTE: The downscale factor for processing (640) is kept for speed.

def run_squat_counter(input_path, output_path):
    """
    Initializes AIGym and processes video frames to count squat repetitions.
    """

    if not os.path.exists(input_path):
        print(f"Error: Video file not found at {input_path}")
        return

    # --------- Video input initialization ----------
    cap = cv2.VideoCapture(input_path)
    if not cap.isOpened():
        print(f"Error reading video file: {input_path}")
        return

    # Output video properties (Original size and FPS)
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)

    video_writer = cv2.VideoWriter(
        output_path,
        cv2.VideoWriter_fourcc(*"mp4v"),
        fps,
        (w, h)
    )

    # --------- AIGym Initialization (for Squats) ----------
    gym = solutions.AIGym(
        # Keypoints for Knee Angle: Hip (11/12), Knee (13/14), Ankle (15/16)
        kpts=[11, 13, 15],
        model="yolo11n-pose.pt", # Using v8 for better performance/compatibility
        # Angles for Squats: low angle = deep squat (DOWN), high angle = standing (UP)
        down_angle=90,  # Threshold for the deep squat (small angle)
        up_angle=130,   # Threshold for standing up (large angle)
        show=False,
        line_width=4,
        verbose=False,
        # CRITICAL FIX: Disables AIGym's default text/HUD
        show_labels=False,
        # Removed 'device=0' for better environment compatibility
    )

    # --------- Custom Rep Count State Variables ---------
    rep_count = 0
    stage = None # 'up' (standing) or 'down' (squatting)
    # This flag ensures we only start counting after the first UP position is established
    first_up_detected = False

    print(f"Starting squat processing: {input_path}")

    while True:
        success, frame = cap.read()
        if not success:
            print("Video processing complete.")
            break

        # Downscale for faster processing
        frame_small = cv2.resize(frame, (640, 640))
        results = gym(frame_small)
        # Frame with only the skeleton overlay (no AIGym text)
        annotated = results.plot_im

        if results.workout_angle:
            angle = results.workout_angle[0]

            top_angle = gym.up_angle    # 130 degrees (Standing up)
            bottom_angle = gym.down_angle # 90 degrees (Deep squat)

            # ------------- SQUAT REP LOGIC (down -> up transition) -------------

            # 1. Detect UP position (Standing up, large angle)
            if angle > top_angle:
                if not first_up_detected:
                    first_up_detected = True

                # Count Rep: completed when transitioning from 'down' to 'up'
                if stage == "down":
                    rep_count += 1

                stage = "up"

            # 2. Detect DOWN position (Squatting deep, small angle)
            elif angle < bottom_angle and first_up_detected:
                stage = "down"

            # ----------- CUSTOM VISUAL OVERLAYS -----------

            # Display Rep Count (Green text)
            cv2.putText(annotated, f"REPS: {rep_count}", (30, 60),
                        cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0, 255, 0), 2)

            # Display Current Stage (Blue for up, Yellow for down)
            stage_text = stage.upper() if stage else 'START'
            stage_color = (0, 255, 255) if stage == "down" else (255, 0, 0)
            cv2.putText(annotated, f"STAGE: {stage_text}", (30, 100),
                        cv2.FONT_HERSHEY_SIMPLEX, 1.0, stage_color, 2)

            # Display Current Angle (White text)
            cv2.putText(annotated, f"ANGLE: {int(angle)}", (30, 140),
                        cv2.FONT_HERSHEY_SIMPLEX, 1.0, (255, 255, 255), 2)


        # Resize back to original video size for saving
        out_frame = cv2.resize(annotated, (w, h))
        video_writer.write(out_frame)

    # --------- Cleanup ---------
    cap.release()
    video_writer.release()
    cv2.destroyAllWindows()

    print("\n-------------------------------------------")
    print(f"Squat tracking complete! Output saved to {VIDEO_OUTPUT_PATH}")
    print(f"Final Rep Count = {rep_count}")
    print("-------------------------------------------\n")

if __name__ == "__main__":
    run_squat_counter(VIDEO_INPUT_PATH, VIDEO_OUTPUT_PATH)
