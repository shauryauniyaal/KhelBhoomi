from ultralytics import YOLO
import cv2
import math
import torch

# ---------- helper: check if posture is a plank ----------
def is_plank(pose_keypoints):
    required = [5, 6, 11, 12]  # L shoulder, R shoulder, L hip, R hip

    # confidence check
    for idx in required:
        if idx >= len(pose_keypoints):
            return False
        if pose_keypoints[idx][2] < 0.4:
            return False

    # extract torso points
    ls, rs = pose_keypoints[5], pose_keypoints[6]
    lh, rh = pose_keypoints[11], pose_keypoints[12]

    shoulder_x = (ls[0] + rs[0]) / 2
    shoulder_y = (ls[1] + rs[1]) / 2
    hip_x      = (lh[0] + rh[0]) / 2
    hip_y      = (lh[1] + rh[1]) / 2

    dx, dy = hip_x - shoulder_x, hip_y - shoulder_y
    angle = abs(math.degrees(math.atan2(dy, dx)))

    # Horizontal torso means plank (with some tolerance)
    return angle < 20 or angle > 160


# -------------------- MAIN FUNCTION --------------------
def process_plank(video_path, output_path, model_path):
    model = YOLO(model_path)   # your pose model path

    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print("❌ Could not load video")
        return None, 0

    w, h = int(cap.get(3)), int(cap.get(4))
    fps = cap.get(cv2.CAP_PROP_FPS)
    if fps is None or fps <= 0:
        fps = 30  # fallback if FPS not detected

    # Output video writer
    # Try avc1 (H.264) first for browser compatibility
    success = False
    try:
        fourcc = cv2.VideoWriter_fourcc(*"avc1")
        out = cv2.VideoWriter(output_path, fourcc, fps, (w, h))
        if out.isOpened():
            success = True
    except:
        pass
    
    if not success:
        # Try VP80 (WebM) - Browser friendly
        try:
            new_output_path = output_path.rsplit('.', 1)[0] + ".webm"
            fourcc = cv2.VideoWriter_fourcc(*"VP80")
            out = cv2.VideoWriter(new_output_path, fourcc, fps, (w, h))
            if out.isOpened():
                output_path = new_output_path
                success = True
        except:
            pass

    if not success:
        # Fallback to mp4v
        print("Warning: avc1 and VP80 failed, falling back to mp4v")
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        out = cv2.VideoWriter(output_path, fourcc, fps, (w, h))

    total_plank_frames = 0      # how many frames you are in plank
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break

        results = model(frame, verbose=False)[0]

        # draw pose points & skeleton here
        overlay = results.plot()  # shows dots + skeleton

        in_plank = False
        if results.keypoints is not None:
            kpts = results.keypoints.data
            if isinstance(kpts, torch.Tensor):
                kpts = kpts.cpu().numpy()

            for person in kpts:
                if is_plank(person):
                    in_plank = True
                    break

        # Count frames where you are in plank
        if in_plank:
            total_plank_frames += 1

        # Convert frames to seconds using FPS
        plank_seconds = total_plank_frames / fps

        # Draw timer text on overlay
        cv2.putText(
            overlay,
            f"Plank Time: {plank_seconds:.1f}s",
            (20, 50),
            cv2.FONT_HERSHEY_SIMPLEX,
            1.2,
            (0, 255, 0) if in_plank else (0, 0, 255),
            3,
        )

        # Save frame
        out.write(overlay)

    cap.release()
    out.release()
    
    return output_path, float(plank_seconds)

if __name__ == "__main__":
    pass
    print("===============================")
