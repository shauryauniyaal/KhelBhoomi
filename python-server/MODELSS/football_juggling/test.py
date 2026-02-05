from ultralytics import YOLO
import cv2
import numpy as np
import datetime
import supervision as sv

import os

def process_juggling(video_path, output_path, model_path):
    # Load the custom model
    model = YOLO(model_path)
    
    # Print classes to verify which one is the ball
    print("Model classes:", model.names)
    
    # Video path
    cap = cv2.VideoCapture(video_path)
    
    if not cap.isOpened():
        print("Error: Could not open video.")
        return None

    # Get video properties
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)
    
    # Output video writer with timestamp
    # Use avc1 for better browser compatibility (H.264)
    try:
        fourcc = cv2.VideoWriter_fourcc(*'avc1')
        out = cv2.VideoWriter(output_path, fourcc, fps, (w, h))
    except:
        # Fallback to mp4v if avc1 is not available
        print("Warning: avc1 codec not found, falling back to mp4v")
        fourcc = cv2.VideoWriter_fourcc(*'mp4v')
        out = cv2.VideoWriter(output_path, fourcc, fps, (w, h))

    # Variables for counting juggles
    juggles_count = 0
    dy_threshold = 1  # Very small threshold to catch tiny juggles
    
    # Track ball center y-coordinates
    # We need to track the direction. 
    # 1 = moving down (y increasing), -1 = moving up (y decreasing)
    prev_y = None
    direction = 0 
    
    # To store the path of the ball for visualization
    ball_path = []
    
    # Store recent foot positions to handle flickering detections
    # List of lists: [[(x, y, h), ...], [(x, y, h), ...], ...]
    recent_feet_history = [] 
    recent_persons_history = [] # Store person detections for thigh juggles
    HISTORY_LEN = 8 # Increased to 8 to catch very fast small juggles
    
    # Store recent ball positions for smoothing
    recent_ball_y = []
    BALL_HISTORY_LEN = 3  # Average over 3 frames for smoothing

    # Initialize Supervision Annotators
    # BoxCornerAnnotator for sporty look
    # Removed length_fraction as it might be deprecated/renamed in this version
    box_annotator = sv.BoxCornerAnnotator(thickness=2)
    # EllipseAnnotator for players (Sporty base marker)
    ellipse_annotator = sv.EllipseAnnotator(
        thickness=2, 
        start_angle=-45, 
        end_angle=235,
        color=sv.Color(255, 20, 147)
    )
    # LabelAnnotator for clean text
    label_annotator = sv.LabelAnnotator(text_scale=0.5, text_thickness=1, text_padding=5)
    # Special LabelAnnotator for Player (Neon Pink BG, Standard Text)
    player_label_annotator = sv.LabelAnnotator(
        text_scale=0.5, 
        text_thickness=1, 
        text_padding=5,
        color=sv.Color(255, 20, 147)
    )

    while cap.isOpened():
        success, frame = cap.read()
        if not success:
            break

        # Run YOLOv8 tracking
        # persist=True is important for tracking, though for simple counting we might just need detection
        results = model.track(frame, persist=True, verbose=False)
        
        # Visualize results on the frame
        # annotated_frame = results[0].plot() # Disable default plotting
        annotated_frame = frame.copy()
        
        # Draw Modern Scoreboard
        # Semi-transparent background
        overlay = annotated_frame.copy()
        cv2.rectangle(overlay, (20, 20), (280, 110), (0, 0, 0), -1) # Black box
        cv2.addWeighted(overlay, 0.6, annotated_frame, 0.4, 0, annotated_frame)
        
        # Sporty Text
        cv2.putText(annotated_frame, "JUGGLES", (35, 55), cv2.FONT_HERSHEY_DUPLEX, 0.6, (200, 200, 200), 1, cv2.LINE_AA)
        cv2.putText(annotated_frame, f"{juggles_count}", (35, 100), cv2.FONT_HERSHEY_DUPLEX, 1.5, (0, 255, 255), 2, cv2.LINE_AA)
        
        # Analyze detections
        if results[0].boxes.id is not None:
            boxes = results[0].boxes.xywh.cpu()
            track_ids = results[0].boxes.id.int().cpu().tolist()
            cls = results[0].boxes.cls.int().cpu().tolist()
            
            # Convert to Supervision Detections
            detections = sv.Detections.from_ultralytics(results[0])
            if results[0].boxes.id is not None:
                detections.tracker_id = results[0].boxes.id.cpu().numpy().astype(int)
            
            # Filter detections
            # Class 2 is Person
            player_detections = detections[detections.class_id == 2]
            other_detections = detections[detections.class_id != 2]

            # Annotate with Supervision
            # Use BoxCorner for Ball and Feet
            annotated_frame = box_annotator.annotate(scene=annotated_frame, detections=other_detections)
            
            # Use Ellipse for Player (Ground style)
            annotated_frame = ellipse_annotator.annotate(scene=annotated_frame, detections=player_detections)
            
            # Create labels
            # 1. Non-Player Labels (Ball, Foot)
            other_labels = [
                f"{model.names[class_id]} {confidence:0.2f}"
                for class_id, confidence
                in zip(other_detections.class_id, other_detections.confidence)
            ]
            annotated_frame = label_annotator.annotate(scene=annotated_frame, detections=other_detections, labels=other_labels)

            # 2. Player Label (Custom Color)
            player_labels = ["PLAYER" for _ in player_detections]
            annotated_frame = player_label_annotator.annotate(
                scene=annotated_frame, 
                detections=player_detections, 
                labels=player_labels
            )

            # 1. Collect all feet positions first
            current_frame_feet = [] # Store (x, y, h_box)
            current_frame_persons = [] # Store (x, y, w_box, h_box)
            ball_data = None # Will store (x, y) of the ball

            for box, track_id, class_id in zip(boxes, track_ids, cls):
                x, y, w_box, h_box = box
                
                if class_id == 1: # Foot
                    current_frame_feet.append((float(x), float(y), float(h_box)))
                elif class_id == 2: # Person
                    current_frame_persons.append((float(x), float(y), float(w_box), float(h_box)))
                elif class_id == 0: # Ball
                    ball_data = (float(x), float(y))
            
            # Update foot history
            recent_feet_history.append(current_frame_feet)
            if len(recent_feet_history) > HISTORY_LEN:
                recent_feet_history.pop(0)

            # Update person history
            recent_persons_history.append(current_frame_persons)
            if len(recent_persons_history) > HISTORY_LEN:
                recent_persons_history.pop(0)
            
            # 2. Process Ball Logic if ball is found
            if ball_data is not None:
                center_x, center_y = ball_data
                
                # Add to ball history for smoothing
                recent_ball_y.append(center_y)
                if len(recent_ball_y) > BALL_HISTORY_LEN:
                    recent_ball_y.pop(0)
                
                # Use smoothed Y position (average of recent positions)
                smoothed_y = sum(recent_ball_y) / len(recent_ball_y)
                
                ball_path.append((int(center_x), int(center_y)))
                if len(ball_path) > 30: # Keep last 30 points
                    ball_path.pop(0)

                # Draw path with gradient effect
                for i in range(1, len(ball_path)):
                    # Fade out older points
                    alpha = i / len(ball_path)
                    thickness = int(2 + 3 * alpha)
                    cv2.line(annotated_frame, ball_path[i-1], ball_path[i], (0, 165, 255), thickness)

                # Counting Logic - use smoothed Y for stability
                if prev_y is not None:
                    dy = smoothed_y - prev_y
                    
                    if dy > dy_threshold:
                        current_direction = 1 # Down
                    elif dy < -dy_threshold:
                        current_direction = -1 # Up
                    else:
                        current_direction = direction 
                    
                    # Check for bounce (Down -> Up) OR Lift (Stationary -> Up)
                    # direction 1 = Down, 0 = Stationary/Unknown
                    if (direction == 1 or direction == 0) and current_direction == -1:
                        print(f"Bounce/Lift detected (Prev Dir: {direction})")
                        
                        # Check proximity to any foot in RECENT HISTORY
                        is_foot_juggle = False
                        min_dist = float('inf')
                        used_threshold = 0
                        
                        # Flatten the history list to check all recent feet
                        all_recent_feet = [foot for frame_feet in recent_feet_history for foot in frame_feet]
                        all_recent_persons = [p for frame_p in recent_persons_history for p in frame_p]
                        
                        if not all_recent_feet and not all_recent_persons:
                             print("  No feet or persons detected in recent history!")
                        else:
                            # GROUND FILTER: Calculate estimated ground level from feet AND persons
                            # The lowest point of any foot or person is likely the ground
                            feet_bottoms = [fy + fh/2 for fx, fy, fh in all_recent_feet]
                            person_bottoms = [py + ph/2 for px, py, pw, ph in all_recent_persons]
                            all_bottoms = feet_bottoms + person_bottoms
                            
                            ground_level = h # Default to bottom of screen
                            avg_h = 20
                            
                            if all_bottoms:
                                ground_level = max(all_bottoms)
                                
                                # Determine scale for threshold
                                if all_recent_feet:
                                    avg_h = sum([fh for fx, fy, fh in all_recent_feet]) / len(all_recent_feet)
                                elif all_recent_persons:
                                    avg_h = (sum([ph for px, py, pw, ph in all_recent_persons]) / len(all_recent_persons)) / 7.0
                            
                            # GROUND FILTER & LIFT VALIDATION
                            # Only apply ground filter if it was a bounce (1 -> -1)
                            # If it was a lift (0 -> -1), we expect it to be at ground level, so SKIP filter.
                            if direction == 1:
                                # If ball is too close to the ground, ignore it
                                # Threshold: Ball center is within 10% of foot height from the ground (Relaxed from 30%)
                                if center_y > (ground_level - (avg_h * 0.1)):
                                    print(f"  Ground Bounce Ignored (Ball Y: {center_y:.1f} vs Ground: {ground_level:.1f})")
                                    cv2.putText(annotated_frame, "Ground Bounce", (int(center_x)-50, int(center_y)+40), 
                                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
                                    direction = current_direction
                                    prev_y = center_y
                                    continue
                            elif direction == 0:
                                # LIFT VALIDATION (Stationary -> Up)
                                # 1. Must be a strong movement to avoid jitter (dy > 10)
                                # 2. Must be near the ground (not starting from hands high up)
                                
                                if abs(dy) < 3: # Reduced to 3 for small juggles
                                    print(f"  Weak Lift Ignored (dy: {abs(dy)})")
                                    # Don't update direction yet, treat as noise
                                    prev_y = smoothed_y
                                    continue
                                    
                                # Check if starting from high up (e.g. hands)
                                # If ball is higher than 3 foot heights from ground, ignore as "Drop" or "Hand start"
                                if center_y < (ground_level - (avg_h * 3.0)):
                                     print(f"  High Start Ignored (Ball Y: {center_y:.1f} vs Ground: {ground_level:.1f})")
                                     direction = current_direction
                                     prev_y = smoothed_y
                                     continue
                                     
                                print("  Valid Lift detected (Strong & Near Ground)")

                        # Check Foot Proximity
                        for fx, fy, fh in all_recent_feet:
                            dist = np.sqrt((center_x - fx)**2 + (center_y - fy)**2)
                            
                            # Dynamic Threshold: 8x the height of the foot bounding box
                            # Increased to 8.0 for small/quick juggles
                            dynamic_thresh = fh * 8.0 
                            
                            if dist < min_dist:
                                min_dist = dist
                                used_threshold = dynamic_thresh
                        
                        # Check if the closest foot is within its own dynamic threshold
                        if min_dist < used_threshold: 
                            juggles_count += 1
                            print(f"  Foot Juggle CONFIRMED! Total: {juggles_count} (Dist: {min_dist:.1f} < {used_threshold:.1f})")
                            # Visual feedback for valid juggle
                            cv2.circle(annotated_frame, (int(center_x), int(center_y)), 20, (0, 255, 0), -1)
                        else:
                            # Fallback: Check Person Proximity (for Thigh/Knee/Header juggles)
                            juggle_type = None
                            
                            for px, py, pw, ph in all_recent_persons:
                                # Define regions
                                person_top = py - ph/2
                                person_bottom = py + ph/2
                                person_left = px - pw/2
                                person_right = px + pw/2
                                
                                # Check X alignment (Generous: within 80% of width on either side)
                                if not (person_left - pw*0.8 < center_x < person_right + pw*0.8):
                                    continue

                                # Check Header (Near top of box)
                                # Allow ball to be significantly above the head (up to 60% of height above top)
                                # And down to the chest level (top 30% of box)
                                if (person_top - ph*0.6) < center_y < (person_top + ph*0.3):
                                    juggle_type = "Header"
                                    break
                                
                                # Check Body/Thigh (Rest of the box)
                                # Overlap slightly with header region to avoid gaps
                                if (person_top + ph*0.1) <= center_y < (person_bottom + ph*0.2):
                                    juggle_type = "Thigh/Body"
                                    break
                            
                            if juggle_type:
                                juggles_count += 1
                                print(f"  {juggle_type} Juggle CONFIRMED! Total: {juggles_count}")
                                cv2.circle(annotated_frame, (int(center_x), int(center_y)), 20, (0, 255, 0), -1)
                                cv2.putText(annotated_frame, juggle_type, (int(center_x)+25, int(center_y)), 
                                          cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
                            else:
                                print(f"  Bounce ignored (Too far: {min_dist:.1f} > {used_threshold:.1f})")
                                # Visual feedback for ignored bounce
                                cv2.circle(annotated_frame, (int(center_x), int(center_y)), 20, (0, 0, 255), -1)
                                
                                dist_text = "Ignored: No Foot/Body" if min_dist == float('inf') else f"Ignored: {int(min_dist)}px"
                                cv2.putText(annotated_frame, dist_text, (int(center_x)+25, int(center_y)), 
                                          cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
                    
                    direction = current_direction
                
                prev_y = smoothed_y 

        # Display count on frame (Removed old simple text)
        # cv2.putText(annotated_frame, f"Juggles: {juggles_count}", (50, 50), 
        #             cv2.FONT_HERSHEY_SIMPLEX, 1.5, (0, 255, 0), 3)

        # Write frame to output
        out.write(annotated_frame)
        
        # Display live video while processing
        # cv2.imshow("Juggling Counter", annotated_frame)
        # if cv2.waitKey(1) & 0xFF == ord("q"):
        #     break

    cap.release()
    out.release()
    cv2.destroyAllWindows()
    
    print(f"Processing complete. Total Juggles: {juggles_count}")
    print(f"Output saved to {output_path}")
    return output_path, juggles_count

if __name__ == "__main__":
    # Example usage
    pass
    
