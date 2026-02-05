from ultralytics import YOLO
import datetime
import cv2
import numpy as np
import os
import supervision as sv

def process_volleyball(video_path, output_path, model_path):
    # Load the custom volleyball model
    volleyball_model = YOLO(model_path)
    
    # Load custom YOLO model for person tracking
    base_model = YOLO(model_path)
    
    cap = cv2.VideoCapture(video_path)
    
    if not cap.isOpened():
        print(f"Error: Could not open video {video_path}")
        return None

    # Get video properties
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)
    
    # Create output directory
    try:
        fourcc = cv2.VideoWriter_fourcc(*'avc1')
        out = cv2.VideoWriter(output_path, fourcc, fps, (w, h))
    except:
        print("Warning: avc1 codec not found, falling back to mp4v")
        fourcc = cv2.VideoWriter_fourcc(*'mp4v')
        out = cv2.VideoWriter(output_path, fourcc, fps, (w, h))

    # Annotators
    # Increased thickness for better visibility
    box_annotator = sv.BoxCornerAnnotator(thickness=4)
    label_annotator = sv.LabelAnnotator(text_scale=0.6, text_thickness=2)

    print("Processing video... This may take a while.")
    
    frame_count = 0
    
    # SPEED OPTIMIZATION: Frame Skipping
    ACTION_INFERENCE_INTERVAL = 5 # Reduced from 10 for better action capture
    last_action_results = None # Store results to reuse

    # Player Stats Tracking
    # player_stats = { player_id: { action_name: count } }
    player_stats = {}
    # Track active action to prevent double counting frames
    # player_active_action = { player_id: action_name }
    player_active_action = {}
    
    # Action Smoothing (Debouncing)
    # player_action_buffer = { player_id: {'action': name, 'frames_left': int} }
    player_action_buffer = {}
    SMOOTHING_FRAMES = 30 # Increased to 30 (approx 1 sec) for better visibility
    
    # Cooldown to prevent multiple counts for the same action
    player_action_cooldown = {}
    ACTION_COOLDOWN_FRAMES = 50 # ~1.5-2 seconds
    # Track the last counted action per player to collapse duplicates
    player_last_counted_action = {}
    player_last_counted_frame = {}
    ACTION_REPEAT_WINDOW = 40  # Frames within which identical actions stay grouped
    
    # Background action boost
    background_action_candidates = {}
    BACKGROUND_ACTION_STREAK_TARGET = 3  # Need 3 consecutive background detections before forcing a count
    BACKGROUND_STREAK_FRAME_GAP = 15     # Max gap between consecutive detections for a streak

    # VIRTUAL ROSTER SYSTEM
    # Maps YOLO IDs to a stable set of Virtual IDs (1-12)
    # virtual_roster = { virtual_id: {'box': [x,y,w,h], 'last_seen_frame': int, 'yolo_id': int} }
    virtual_roster = {}
    MAX_PLAYERS = 12
    next_virtual_id = 1

    while cap.isOpened():
        success, frame = cap.read()
        if not success:
            break
        
        frame_count += 1

        # 1. Detect Actions (OPTIMIZED)
        # Only run heavy inference every N frames
        if frame_count % ACTION_INFERENCE_INTERVAL == 0:
            # Use higher resolution for better detection accuracy
            # augment=True enables test-time augmentation (TTA) for better results
            action_results = volleyball_model(
                frame, 
                verbose=False, 
                conf=0.15,      # Slightly higher base confidence
                imgsz=640,      # Explicit image size for consistency
                iou=0.45,       # NMS IoU threshold - lower = fewer overlapping boxes
                max_det=20,     # Max detections per frame (players on court)
                agnostic_nms=True  # Class-agnostic NMS to reduce duplicates
            )
            last_action_results = action_results
        else:
             # Reuse previous results (or skip if none yet)
            if last_action_results:
                action_results = last_action_results
            else:
                # First few frames, force run
                action_results = volleyball_model(
                    frame, 
                    verbose=False, 
                    conf=0.15,
                    imgsz=640,
                    iou=0.45,
                    max_det=20,
                    agnostic_nms=True
                )
                last_action_results = action_results
        
        # 2. Track Persons
        base_results = base_model.track(
            frame, 
            persist=True, 
            classes=[0], 
            conf=0.1, # Lower detection threshold
            verbose=False
        )
        
        raw_persons = [] # List of {'id': int, 'box': [x1, y1, x2, y2]}
        
        if base_results[0].boxes.id is not None:
            boxes = base_results[0].boxes.xyxy.cpu().numpy()
            ids = base_results[0].boxes.id.cpu().numpy().astype(int)
            
            for box, id in zip(boxes, ids):
                px1, py1, px2, py2 = box
                ph = py2 - py1
                if ph < (h * 0.12) or py2 < (h * 0.55):
                    continue
                raw_persons.append({'id': id, 'box': box})
        
        # --- VIRTUAL ID MAPPING ---
        # Map raw YOLO IDs to Virtual IDs
        current_frame_virtual_persons = [] # List of {'id': virtual_id, 'box': box}
        
        # 1. Update existing mappings if YOLO ID matches
        # 2. If new YOLO ID, try to match to existing Virtual ID by position
        
        # Create a map of current frame YOLO IDs
        yolo_id_to_box = {p['id']: p['box'] for p in raw_persons}
        
        # Step 1: Carry over known YOLO IDs
        active_virtual_ids = []
        
        for vid, data in list(virtual_roster.items()):
            yolo_id = data.get('yolo_id')
            
            # If this Virtual Player's YOLO ID is present in this frame
            if yolo_id in yolo_id_to_box:
                # Update position
                box = yolo_id_to_box[yolo_id]
                virtual_roster[vid]['box'] = box
                virtual_roster[vid]['last_seen_frame'] = frame_count
                current_frame_virtual_persons.append({'id': vid, 'box': box})
                active_virtual_ids.append(vid)
                # Remove from available YOLO IDs to process
                del yolo_id_to_box[yolo_id]
            else:
                # YOLO ID lost. Keep virtual player in memory but mark as unseen
                # We might re-assign this VID to a new YOLO ID based on position below
                pass
                
        # Step 2: Process remaining (new/unmapped) YOLO IDs
        for yolo_id, box in yolo_id_to_box.items():
            bx1, by1, bx2, by2 = box
            center = ((bx1 + bx2)/2, (by1 + by2)/2)
            
            # Try to find closest "Lost" Virtual Player
            best_vid = None
            min_dist = float('inf')
            
            for vid, data in virtual_roster.items():
                if vid in active_virtual_ids:
                    continue # Already matched this frame
                
                # Calculate distance to last known position
                last_box = data['box']
                lx1, ly1, lx2, ly2 = last_box
                last_center = ((lx1 + lx2)/2, (ly1 + ly2)/2)
                
                dist = np.sqrt((center[0]-last_center[0])**2 + (center[1]-last_center[1])**2)
                
                # Threshold: Must be reasonably close (e.g., 100px)
                if dist < 150 and dist < min_dist:
                    min_dist = dist
                    best_vid = vid
            
            if best_vid is not None:
                # Re-assign this Virtual ID to the new YOLO ID
                virtual_roster[best_vid]['yolo_id'] = yolo_id
                virtual_roster[best_vid]['box'] = box
                virtual_roster[best_vid]['last_seen_frame'] = frame_count
                current_frame_virtual_persons.append({'id': best_vid, 'box': box})
                active_virtual_ids.append(best_vid)
                # print(f"Re-mapped YOLO {yolo_id} to Virtual {best_vid} (Dist: {min_dist:.1f})")
            else:
                # No match found. Create new Virtual ID if under limit
                if len(virtual_roster) < MAX_PLAYERS:
                    vid = next_virtual_id
                    next_virtual_id += 1
                    virtual_roster[vid] = {
                        'yolo_id': yolo_id,
                        'box': box,
                        'last_seen_frame': frame_count
                    }
                    current_frame_virtual_persons.append({'id': vid, 'box': box})
                    # print(f"New Player: Virtual {vid} (YOLO {yolo_id})")
                else:
                    # Roster full. 
                    # Option A: Ignore (Strict 12 players)
                    # Option B: Replace the "most stale" player (LRU)
                    
                    # Find player not seen for longest time
                    stale_vid = None
                    max_frames_missed = 0
                    
                    for vid, data in virtual_roster.items():
                        missed = frame_count - data['last_seen_frame']
                        if missed > max_frames_missed:
                            max_frames_missed = missed
                            stale_vid = vid
                    
                    # If a player hasn't been seen for > 60 frames (2 sec), replace them
                    if stale_vid is not None and max_frames_missed > 60:
                        # print(f"Replacing Stale Player {stale_vid} with New YOLO {yolo_id}")
                        virtual_roster[stale_vid] = {
                            'yolo_id': yolo_id,
                            'box': box,
                            'last_seen_frame': frame_count
                        }
                        current_frame_virtual_persons.append({'id': stale_vid, 'box': box})
                    else:
                        # Cannot add new player, roster full and active
                        pass

        # Use Virtual Persons for Action Association
        persons = current_frame_virtual_persons
        
        # Filter Actions based on Ball Proximity
        valid_detections_list = []
        current_frame_player_actions = {} # { player_id: action_name }
        
        if action_results[0].boxes is not None:
            boxes = action_results[0].boxes.xyxy.cpu().numpy()
            confidences = action_results[0].boxes.conf.cpu().numpy()
            class_ids = action_results[0].boxes.cls.cpu().numpy().astype(int)
            
            for i in range(len(boxes)):
                x1, y1, x2, y2 = boxes[i]
                cls_id = class_ids[i]
                conf = confidences[i]
                action_name = volleyball_model.names[cls_id]
                
                # Calculate center of action box
                a_center_x = (x1 + x2) / 2
                a_center_y = (y1 + y2) / 2
                
                box_h = y2 - y1
                
                # AUDIENCE FILTER for Actions
                # Filter small or high-up detections
                # Increased threshold to 35% of screen height to filter more audience
                if box_h < (h * 0.12) or y2 < (h * 0.35):
                    continue
                
                # Determine if player is in background (smaller box)
                # Players in foreground have larger bounding boxes
                # If box height is less than 25% of screen height, consider background
                is_background = box_h < (h * 0.25)
                
                # FALLBACKS (Use confidence thresholds when ball proximity isn't available)
                is_valid = False
                # ADJUSTED THRESHOLDS based on model labels:
                # 0: a_surve, 1: attacker, 2: b_surve, 3: block, 4: blocker, 
                # 5: blocking, 6: defense, 7: digging, 8: over, 9: passing, 
                # 10: serving, 11: setting, 12: spike, 13: spiking
                if not is_background:
                    # FOREGROUND FALLBACK THRESHOLDS
                    if action_name in ['spiking', 'spike', 'attacker']:
                        is_valid = conf > 0.70
                    elif action_name in ['setting', 'over']:
                        is_valid = conf > 0.80
                    elif action_name in ['digging', 'defense']:
                        is_valid = conf > 0.70
                    elif action_name in ['serving', 'a_surve', 'b_surve']:
                        is_valid = conf > 0.80
                    elif action_name in ['blocking', 'block', 'blocker']:
                        is_valid = conf > 0.70
                    elif action_name == 'passing':
                        is_valid = conf > 0.80
                    else:
                        is_valid = conf > 0.80
                else:
                    # BACKGROUND FALLBACK THRESHOLDS (VERY STRICT - far team is unreliable)
                    if action_name in ['spiking', 'spike', 'attacker']:
                        is_valid = conf > 0.70
                    elif action_name in ['setting', 'over']:
                        is_valid = conf > 0.50
                    elif action_name in ['digging', 'defense']:
                        is_valid = conf > 0.70
                    elif action_name in ['serving', 'a_surve', 'b_surve']:
                        is_valid = conf > 0.60
                    elif action_name in ['blocking', 'block', 'blocker']:
                        is_valid = conf > 0.70
                    elif action_name == 'passing':
                        is_valid = conf > 0.60
                    else:
                        is_valid = conf > 0.50

                if is_valid:
                    # Associate Action with Tracked Person
                    best_iou = 0
                    best_person_id = None
                    
                    # Action Box Area
                    action_area = (x2 - x1) * (y2 - y1)
                    
                    for person in persons:
                        px1, py1, px2, py2 = person['box']
                        pid = person['id']
                        
                        # Calculate Intersection
                        ix1 = max(x1, px1)
                        iy1 = max(y1, py1)
                        ix2 = min(x2, px2)
                        iy2 = min(y2, py2)
                        
                        if ix2 > ix1 and iy2 > iy1:
                            intersection = (ix2 - ix1) * (iy2 - iy1)
                            # Use Intersection over Action Area (Coverage)
                            # Because action box is usually tighter or similar to person box
                            coverage = intersection / action_area
                            
                            if coverage > best_iou:
                                best_iou = coverage
                                best_person_id = pid
                    
                    if best_person_id is not None and best_iou > 0.5:
                        forced_background = False
                        if not is_valid and is_background:
                            candidate = background_action_candidates.get(best_person_id)
                            if candidate and candidate['action'] == action_name and (frame_count - candidate['last_frame']) <= BACKGROUND_STREAK_FRAME_GAP:
                                candidate['streak'] += 1
                            else:
                                candidate = {'action': action_name, 'streak': 1}
                            candidate['last_frame'] = frame_count

                            if candidate['streak'] >= BACKGROUND_ACTION_STREAK_TARGET:
                                is_valid = True
                                forced_background = True
                                background_action_candidates.pop(best_person_id, None)
                            else:
                                background_action_candidates[best_person_id] = candidate
                        else:
                            background_action_candidates.pop(best_person_id, None)

                        if is_valid:
                            current_frame_player_actions[best_person_id] = {
                                'action': action_name,
                                'conf': conf,
                                'class_id': cls_id
                            }
                            # DEBUG: Print Confidence
                            print(f"[DEBUG] Frame {frame_count}: Action '{action_name}' Conf: {conf:.4f} -> Player {best_person_id}")
                            if forced_background:
                                print(f"[DEBUG] Forced background laised for Player {best_person_id} after {BACKGROUND_ACTION_STREAK_TARGET} frames")
                        else:
                            valid_detections_list.append([x1, y1, x2, y2, conf, cls_id])
                    else:
                        valid_detections_list.append([x1, y1, x2, y2, conf, cls_id])

        # Update Player Stats with Smoothing
        # Logic: 
        # 1. If action detected: Update buffer, set active action.
        # 2. If NO action detected: Check buffer. If buffer has frames, keep old action.
        
        # First, update buffers for players with CURRENT detections
        for pid, data in current_frame_player_actions.items():
            player_action_buffer[pid] = {
                'action': data['action'], 
                'conf': data['conf'],
                'class_id': data['class_id'],
                'frames_left': SMOOTHING_FRAMES
            }
            
        # Now determine the "Effective Action" for all players
        effective_actions = {}
        
        # Check all players in roster
        for pid in list(virtual_roster.keys()):
            # Get current detection if any
            current_data = current_frame_player_actions.get(pid)
            
            if current_data:
                effective_actions[pid] = current_data['action']
            else:
                # Check buffer
                if pid in player_action_buffer:
                    buf = player_action_buffer[pid]
                    if buf['frames_left'] > 0:
                        effective_actions[pid] = buf['action']
                        buf['frames_left'] -= 1
                    else:
                        effective_actions[pid] = None
                        del player_action_buffer[pid]
                else:
                    effective_actions[pid] = None

        # Count Changes based on Effective Actions
        for pid, action in effective_actions.items():
            # Decrement cooldown
            if pid in player_action_cooldown and   player_action_cooldown[pid] > 0:
                player_action_cooldown[pid] -= 1
                
            last_action = player_active_action.get(pid)
            
            if action is not None and action != last_action:
                repeat_action = player_last_counted_action.get(pid)
                repeat_frame = player_last_counted_frame.get(pid, 0)
                repeat_block = (repeat_action == action and (frame_count - repeat_frame) < ACTION_REPEAT_WINDOW)
                if not repeat_block:
                    # New action detected!
                    if player_action_cooldown.get(pid, 0) == 0:
                        if pid not in player_stats:
                            player_stats[pid] = {}
                        if action not in player_stats[pid]:
                            player_stats[pid][action] = 0
                        player_stats[pid][action] += 1
                        print(f"Player {pid}: {action} (Total: {player_stats[pid][action]})")
                        player_action_cooldown[pid] = ACTION_COOLDOWN_FRAMES
                        player_last_counted_action[pid] = action
                        player_last_counted_frame[pid] = frame_count
                
            # Update active action
            player_active_action[pid] = action
        # Create Supervision Detections for valid actions
        annotated_frame = frame.copy()
        
        # Collect buffered detections for visualization
        buffered_detections_list = []
        for pid, buf in player_action_buffer.items():
            if pid in virtual_roster:
                box = virtual_roster[pid]['box']
                buffered_detections_list.append([box[0], box[1], box[2], box[3], buf['conf'], buf['class_id']])
        
        # Combine unassigned valid detections with buffered player detections
        all_valid_detections = valid_detections_list + buffered_detections_list

        if all_valid_detections:
            valid_detections = np.array(all_valid_detections)
            detections = sv.Detections(
                xyxy=valid_detections[:, :4],
                confidence=valid_detections[:, 4],
                class_id=valid_detections[:, 5].astype(int)
            )
            
            # Annotate
            annotated_frame = box_annotator.annotate(scene=annotated_frame, detections=detections)
            
            labels = [
                f"{volleyball_model.names[class_id]} {confidence:0.2f}"
                for class_id, confidence
                in zip(detections.class_id, detections.confidence)
            ]
            annotated_frame = label_annotator.annotate(scene=annotated_frame, detections=detections, labels=labels)
            
        # Draw Ball (Optional, for debugging)
        out.write(annotated_frame)
        
        # Resize for display only (improves responsiveness)
        # display_frame = annotated_frame
        # if w > 1280:
        #     scale = 1280 / w
        #     display_frame = cv2.resize(annotated_frame, (1280, int(h * scale)))
            
        # cv2.imshow("Volleyball Filtered", display_frame)
        # if cv2.waitKey(1) & 0xFF == ord("q"):
        #     break

    cap.release()
    out.release()
    cv2.destroyAllWindows()
    print(f"Saved filtered output to {output_path}")
    
    return output_path, player_stats

if __name__ == "__main__":
    pass