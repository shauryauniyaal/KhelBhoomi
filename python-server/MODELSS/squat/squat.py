import cv2
from ultralytics import YOLO, solutions

def process_squats(input_path, output_path, model_path):
    # ---------- Load Model ----------
    # Note: solutions.AIGym loads its own model internally if 'model' arg is passed as string.
    # However, to be consistent with other scripts where we might pass a custom model path,
    # we can try to pass the model object or path.
    # The AIGym class in ultralytics.solutions takes 'model' as a path string.
    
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

    # ---------- AIGym Squat Counter ----------
    # Using the parameters seen in the file content but adapted
    gym_object = solutions.AIGym(
        model=model_path,
        line_thickness=2,
        show=False,  # Disable display
        pose_type="squat",
        kpt_to_track=[11, 13, 15]  # Hip, Knee, Ankle
    )

    # ---------- PROCESS VIDEO ----------
    final_count = 0
    while True:
        ret, frame = cap.read()
        if not ret: break
        
        # Count Squats
        # AIGym.monitor() handles tracking internally if we pass the frame
        frame = gym_object.monitor(frame)
        
        # Update count if available
        if hasattr(gym_object, 'count'):
             # AIGym stores counts in a list per track_id, we take the sum or max
             final_count = sum(gym_object.count)

        writer.write(frame)

    cap.release()
    writer.release()
    print(f"Total Squats Counted = {final_count}")
    return output_path, int(final_count)

if __name__ == "__main__":
    pass
