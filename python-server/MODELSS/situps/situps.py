import cv2
from ultralytics import YOLO
import math

# ---------- Angle Helper Function ----------
def calculate_angle(a, b, c):
    ang = math.degrees(math.atan2(c[1]-b[1], c[0]-b[0]) -
                       math.atan2(a[1]-b[1], a[0]-b[0]))
    return abs(ang if ang <= 180 else 360-ang)

def process_situps(input_path, output_path, model_path):
    # ---------- Load Model ----------
    model = YOLO(model_path)

    cap = cv2.VideoCapture(input_path)
    if not cap.isOpened():
        print("Error: Video not found!")
        return None, 0

    # ---------- Output Video ----------
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)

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

    # ---------- Sit-Up Counter Variables ----------
    count = 0
    stage = None
    first_up_detected = False     # prevents starting pose rep

    # ---------- PROCESS VIDEO ----------
    while True:
        ret, frame = cap.read()
        if not ret: break

        results = model(frame, pose=True, verbose=False)
        kpts = results[0].keypoints.xy[0].cpu() if len(results[0].keypoints) else None

        if kpts is not None:
            # Body keypoints
            shoulder = kpts[5]   # left shoulder
            hip      = kpts[11]  # left hip
            knee     = kpts[13]  # left knee

            angle = calculate_angle(shoulder, hip, knee)

            # ------------ SIT-UP LOGIC ------------
            up_thresh   = 120   # adjust if needed
            down_thresh = 80

            # Sitting UP
            if angle > up_thresh:
                if not first_up_detected:
                    first_up_detected = True  # ignore first up
                    stage = "up"
                else:
                    if stage == "down":
                        count += 1            # REP!
                    stage = "up"

            # Lying DOWN
            elif angle < down_thresh and first_up_detected:
                stage = "down"

            # ----------- DISPLAY TEXT -----------
            cv2.putText(frame, f"Sit-Ups: {count}", (30, 60),
                        cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0,255,0), 3)
            cv2.putText(frame, f"Angle: {int(angle)}", (30, 100),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255,255,255), 2)
            cv2.putText(frame, f"Stage: {stage}", (30, 140),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0,200,255), 2)

        writer.write(frame)

    cap.release()
    writer.release()
    print(f"Total Sit-Ups Counted = {count}")
    return output_path, int(count)

if __name__ == "__main__":
    pass
