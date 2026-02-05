import cv2
from ultralytics import solutions
import os

def process_pushups(input_path, output_path, model_path):
    # --------- Video input ----------
    cap = cv2.VideoCapture(input_path)
    if not cap.isOpened():
        print("Error opening video")
        return None, 0

    # --------- Output MP4 ----------
    w, h, fps = (int(cap.get(x)) for x in (
        cv2.CAP_PROP_FRAME_WIDTH,
        cv2.CAP_PROP_FRAME_HEIGHT,
        cv2.CAP_PROP_FPS
    ))
    success = False
    try:
        fourcc = cv2.VideoWriter_fourcc(*"avc1")
        writer = cv2.VideoWriter(output_path, fourcc, fps, (w, h))
        if writer.isOpened():
            success = True
    except:
        pass
    
    if not success:
        try:
            new_output_path = output_path.rsplit('.', 1)[0] + ".webm"
            fourcc = cv2.VideoWriter_fourcc(*"VP80")
            writer = cv2.VideoWriter(new_output_path, fourcc, fps, (w, h))
            if writer.isOpened():
                output_path = new_output_path
                success = True
        except:
            pass

    if not success:
        print("Warning: avc1 and VP80 failed, falling back to mp4v")
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        writer = cv2.VideoWriter(output_path, fourcc, fps, (w, h))

    # --------- AIGym Init ----------
    gym = solutions.AIGym(
        show=False,          # don't open window
        model=model_path,
        kpts=[5, 7, 9],      # adjust if needed
        line_width=3,
        verbose=False,
        show_labels=False    # ⛔ VERY IMPORTANT: disable AIGym HUD text
    )

    # --------- Custom Rep Count Logic ---------
    rep_count = 0
    stage = None
    first_up_detected = False

    while cap.isOpened():
        ok, frame = cap.read()
        if not ok:
            break

        results = gym(frame)          # run AIGym
        annotated = results.plot_im   # skeleton only (no AIGym text now)

        if results.workout_angle:
            angle = results.workout_angle[0]
            up_angle = gym.up_angle
            down_angle = gym.down_angle

            # ------------- REP LOGIC (down -> up) -------------
            if angle > up_angle:  # UP
                if not first_up_detected:
                    first_up_detected = True
                    stage = "up"
                else:
                    if stage == "down":
                        rep_count += 1
                    stage = "up"

            elif angle < down_angle and first_up_detected:
                stage = "down"

            # ----------- OUR OWN OVERLAYS ONLY -----------
            cv2.putText(annotated, f"Reps: {rep_count}", (30, 60),
                        cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0, 255, 0), 2)

        writer.write(annotated)

    cap.release()
    writer.release()
    cv2.destroyAllWindows()

    print("Final Rep Count =", rep_count)
    return output_path, int(rep_count)

if __name__ == "__main__":
    pass