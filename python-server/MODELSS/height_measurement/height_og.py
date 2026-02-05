import cv2
import numpy as np
import math
from ultralytics import YOLO

def process_height(input_path, output_path, model_path):
    # --- CONFIGURATION ---
    # Average Interpupillary Distance (IPD) for adults is ~63mm (6.3cm)
    AVG_IPD_CM = 6.3 

    # Initialize Pose Model
    print(f"Loading YOLO Pose Model from {model_path}...")
    model = YOLO(model_path)

    cap = cv2.VideoCapture(input_path)
    if not cap.isOpened():
        print(f"Error: Could not open video {input_path}")
        return None, 0

    # --- OUTPUT SAVING SETUP ---
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)
    if fps == 0: fps = 30

    # Codec Fallback Logic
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

    height_readings = []

    while cap.isOpened():
        success, frame = cap.read()
        if not success:
            break

        # Run YOLO Pose inference
        results = model(frame, verbose=False)

        if len(results[0].keypoints) > 0:
            # Loop through all detected persons
            for idx, kps in enumerate(results[0].keypoints):
                # Keypoints data shape: (17, 3) -> 17 points, [x, y, conf]
                # COCO Keypoint IDs: 0:Nose, 1:L-Eye, 2:R-Eye, ... 15:L-Ankle, 16:R-Ankle
                kp_data = kps.data[0].cpu().numpy()
                
                left_eye = kp_data[1]
                right_eye = kp_data[2]
                
                # Confidence check: Ensure detection is confident for eyes and ankles
                if left_eye[2] > 0.5 and right_eye[2] > 0.5:
                    
                    # 1. Calculate Pixel Distance between Eyes (Euclidean Distance)
                    eye_dist_px = math.sqrt(
                        (left_eye[0] - right_eye[0])**2 + 
                        (left_eye[1] - right_eye[1])**2
                    )
                    
                    # Avoid division by zero or super blurry/small faces
                    if eye_dist_px > 10: 
                        
                        # 2. Calculate Scale (Pixels per CM) based on Eyes
                        px_per_cm = eye_dist_px / AVG_IPD_CM
                        
                        # 3. Get Full Body Height from Bounding Box
                        # We use the box coordinates for total height (Top of head to sole of shoe)
                        box = results[0].boxes.xyxy[idx].cpu().numpy()
                        x1, y1, x2, y2 = box
                        person_height_px = y2 - y1
                        
                        # 4. Calculate Real Height
                        real_height_cm = person_height_px / px_per_cm
                        height_readings.append(real_height_cm)
                        
                        # Convert to Feet and Inches
                        total_inches = real_height_cm / 2.54
                        feet = int(total_inches // 12)
                        inches = int(total_inches % 12)
                        
                        # --- VISUALIZATION ---
                        # Draw bounding box
                        cv2.rectangle(frame, (int(x1), int(y1)), (int(x2), int(y2)), (0, 255, 0), 2)
                        
                        # Draw line between eyes to show measurement source
                        cv2.line(frame, (int(left_eye[0]), int(left_eye[1])), 
                                 (int(right_eye[0]), int(right_eye[1])), (0, 0, 255), 2)
                        
                        # Display Info
                        label_cm = f"{real_height_cm:.0f} cm"
                        label_ft_in = f"{feet}' {inches}\""
                        
                        # Show CM
                        cv2.putText(frame, label_cm, (int(x1), int(y1) - 10), 
                                    cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2)
                        # Show Ft/In
                        cv2.putText(frame, label_ft_in, (int(x1), int(y1) - 35), 
                                    cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2)
        
        writer.write(frame)

    cap.release()
    writer.release()
    
    avg_height = 0.0
    if height_readings:
        avg_height = sum(height_readings) / len(height_readings)
        
    print(f"Processing complete. Average Height: {avg_height:.2f} cm")
    return output_path, float(avg_height)
