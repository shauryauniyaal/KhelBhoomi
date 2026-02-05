import cv2
import torch
import numpy as np
from ultralytics import YOLO

def process_vertical_jump(input_path, output_path, model_path, user_height_cm=170):
    # =========== 1. User height input ===========
    # user_height_cm is passed as argument
    print(f"Using user height: {user_height_cm} cm")

    # =========== 2. Device ===========
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print("Using device:", device)

    # =========== 3. Load pose model ===========
    model = YOLO(model_path)
    model.to(device)

    # =========== 4. Video input ===========
    cap = cv2.VideoCapture(input_path)
    if not cap.isOpened():
        print(f"Error: Cannot open video {input_path}")
        return None, 0

    w  = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h  = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)

    # =========== 5. Output video ===========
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

    # =========== 6. Jump tracking state ===========
    jumps = 0
    stage = "ground"          # "ground" or "air"
    baseline_hip = None       # standing hip y-position
    peak_hip = None           # highest hip (smallest y) during jump
    max_height = 0.0          # Track max height

    # We need a scale factor (pixels -> cm).
    # We'll estimate it from the person's full height in the first valid frame.
    pixels_per_cm = None

    # Keypoint indices (COCO format):
    # 0: nose, 11: left_hip, 12: right_hip, 15: left_ankle, 16: right_ankle
    # We'll use average of hips for center of mass approximation.
    # We'll use ankles to determine full body height (nose to ankle).

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        results = model(frame, verbose=False)
        
        # If no person detected, just write frame
        if not results[0].keypoints or len(results[0].keypoints) == 0:
            writer.write(frame)
            continue

        # Take the first person
        kpts = results[0].keypoints.xy[0].cpu().numpy()  # (17, 2)
        
        # Check confidence or visibility if needed (omitted for simplicity)
        
        # Get keypoints
        nose = kpts[0]
        l_hip = kpts[11]
        r_hip = kpts[12]
        l_ankle = kpts[15]
        r_ankle = kpts[16]

        # Check if keypoints are valid (not [0,0])
        if np.all(nose == 0) or np.all(l_ankle == 0):
            # Can't estimate scale if we don't see full body
            writer.write(frame)
            continue

        # 1. Calculate Scale (only once or update? Let's do once for stability)
        if pixels_per_cm is None:
            # Height in pixels: nose y to average ankle y
            avg_ankle_y = (l_ankle[1] + r_ankle[1]) / 2
            person_height_px = abs(avg_ankle_y - nose[1])
            
            if person_height_px > 50: # sanity check
                pixels_per_cm = person_height_px / user_height_cm
                print(f"Scale estimated: {pixels_per_cm:.2f} px/cm")
            else:
                writer.write(frame)
                continue

        # 2. Track Hip Center
        hip_center_y = (l_hip[1] + r_hip[1]) / 2

        # 3. Logic
        # We assume the person starts standing (ground).
        # We update baseline_hip while on ground.
        
        # Simple state machine based on hip position relative to baseline
        if baseline_hip is None:
            baseline_hip = hip_center_y
        
        # Drift correction for baseline (slowly adapt if standing still)
        # If hip is close to baseline, update baseline
        if abs(hip_center_y - baseline_hip) < 20 * pixels_per_cm: # within 20cm
             baseline_hip = 0.95 * baseline_hip + 0.05 * hip_center_y
             stage = "ground"
        
        # Detect Jump Start
        # If hip moves UP significantly (y decreases)
        jump_thresh_px = 10 * pixels_per_cm # 10 cm threshold to consider it a jump
        
        if stage == "ground":
            if (baseline_hip - hip_center_y) > jump_thresh_px:
                stage = "air"
                peak_hip = hip_center_y # start tracking peak
        
        elif stage == "air":
            # Update peak (min y is highest point)
            if hip_center_y < peak_hip:
                peak_hip = hip_center_y
            
            # Detect Landing
            # If hip comes back down near baseline
            if (baseline_hip - hip_center_y) < (jump_thresh_px / 2):
                stage = "ground"
                jumps += 1
                
                # Calculate Jump Height
                jump_height_px = baseline_hip - peak_hip
                jump_height_cm = jump_height_px / pixels_per_cm
                
                # Draw result on frame (will persist for a bit? or just print)
                print(f"Jump {jumps}: {jump_height_cm:.1f} cm")
                
                # Reset peak
                peak_hip = None

        # 4. Draw Info
        # cv2.putText(frame, f"Jumps: {jumps}", (30, 50), 
        #             cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
        
        if stage == "air" and peak_hip is not None:
            current_h_px = baseline_hip - peak_hip
            current_h_cm = current_h_px / pixels_per_cm
            if current_h_cm > max_height:
                max_height = current_h_cm
            cv2.putText(frame, f"Height: {current_h_cm:.1f} cm", (30, 90), 
                        cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 255), 2)

        writer.write(frame)

    cap.release()
    writer.release()
    print(f"Max Vertical Reach: {max_height:.1f} cm")
    return output_path, float(max_height)

if __name__ == "__main__":
    pass
