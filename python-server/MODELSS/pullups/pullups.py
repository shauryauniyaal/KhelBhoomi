import cv2
import os
from ultralytics import solutions

def process_pullups(input_path, output_path, model_path):
    """
    Initializes AIGym and processes video frames to count pull-up repetitions.

    Args:
        input_path (str): Path to the input video file.
        output_path (str): Path to save the output video file.
        model_path (str): Path to the YOLO pose model.
    """

    if not os.path.exists(input_path):
        print(f"Error: Video file not found at {input_path}")
        return None, 0

    # --------- Video input initialization ----------
    cap = cv2.VideoCapture(input_path)
    if not cap.isOpened():
        print(f"Error reading video file: {input_path}")
        return None, 0

    fps = cap.get(cv2.CAP_PROP_FPS)
    out_fps = max(10, int(fps // 2)) # Process every 2nd frame for efficiency
    
    # Output resolution
    out_w, out_h = 480, 480

    # --------- Video output initialization ----------
    success = False
    try:
        fourcc = cv2.VideoWriter_fourcc(*"avc1")
        video_writer = cv2.VideoWriter(output_path, fourcc, out_fps, (out_w, out_h))
        if video_writer.isOpened():
            success = True
    except:
        pass
    
    if not success:
        try:
            new_output_path = output_path.rsplit('.', 1)[0] + ".webm"
            fourcc = cv2.VideoWriter_fourcc(*"VP80")
            video_writer = cv2.VideoWriter(new_output_path, fourcc, out_fps, (out_w, out_h))
            if video_writer.isOpened():
                output_path = new_output_path
                success = True
        except:
            pass

    if not success:
        print("Warning: avc1 and VP80 failed, falling back to mp4v")
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        video_writer = cv2.VideoWriter(output_path, fourcc, out_fps, (out_w, out_h))

    # --------- AIGym Initialization (for Pull-ups) ----------
    gym = solutions.AIGym(
        # Keypoints for elbow angle (Shoulder-Elbow-Wrist)
        kpts=[5, 7, 9],
        model=model_path,
        # Angles define the thresholds:
        # Pull-ups: small angle (70) = contracted (top), large angle (150) = extended (bottom)
        down_angle=70,  # Angle for the 'up' position (contracted)
        up_angle=150,   # Angle for the 'down' position (extended)
        show=False,
        line_width=4,
        verbose=False,
        # CRITICAL FIX: Disables AIGym's default text/HUD
        show_labels=False
    )

    # --------- Custom Rep Count State Variables ---------
    rep_count = 0
    stage = None # 'up' (pulled up) or 'down' (extended)
    first_down_detected = False # Ensures a full rep starts from the extended position

    print(f"Starting pull-up processing: {input_path}")
    frame_id = 0

    while True:
        success, frame = cap.read()
        if not success:
            print("Video processing complete.")
            break

        frame_id += 1

        # Skip frames based on output FPS setting
        if frame_id % 2 != 0:
            continue

        # Resize the frame for faster processing and smaller output file
        frame_small = cv2.resize(frame, (out_w, out_h))
        results = gym(frame_small)
        # Frame with only the skeleton overlay (no AIGym text)
        annotated = results.plot_im

        if results.workout_angle:
            angle = results.workout_angle[0]

            top_angle = gym.down_angle
            bottom_angle = gym.up_angle

            # ------------- PULL-UP REP LOGIC (down -> up transition) -------------

            # 1. Detect fully extended position (Bottom of the rep, large angle)
            if angle > bottom_angle:
                stage = "down"
                first_down_detected = True

            # 2. Detect fully contracted position (Top of the rep, small angle)
            elif angle < top_angle and first_down_detected:
                # Count Rep: completed when transitioning from 'down' to 'up'
                if stage == "down":
                    rep_count += 1
                
                stage = "up"

            # ----------- CUSTOM VISUAL OVERLAYS -----------

            # Display Rep Count (Green text)
            cv2.putText(annotated, f"REPS: {rep_count}", (30, 60),
                        cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0, 255, 0), 2)

            # Display Stage (Up/Down)
            stage_text = stage.upper() if stage else "READY"
            stage_color = (0, 255, 255) if stage == "down" else (0, 0, 255) # Yellow for down, Red for up
            cv2.putText(annotated, f"STAGE: {stage_text}", (30, 100),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.7, stage_color, 2)

        # Write the processed frame to output video
        video_writer.write(annotated)

    # Release resources
    cap.release()
    video_writer.release()
    cv2.destroyAllWindows()

    print(f"Processing complete. Output saved to: {output_path}")
    return output_path, int(rep_count)

if __name__ == "__main__":
    pass
