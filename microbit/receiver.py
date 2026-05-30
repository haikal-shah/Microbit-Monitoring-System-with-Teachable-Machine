radio.set_group(24)

# System Variables
current_state = "R"       # Default to "R" (Room/Empty)
alarm_active = False      # Track if the main emergency siren is running
state_start_time = 0      # Tracks how long they have been in the current state
fall_detected_time = 0    # Tracks when a fall first started
beeped_too_long = False   # Prevents the "Too Long" beep from looping forever

# Configuration (Change these values easily for testing)
TOO_LONG_TIMEOUT = 10000  # 10 seconds for demo testing (Change to 7200000 for 2 hours)

# Create your custom sitting/standing grid face
normal_face = images.create_image("""
    . # . # .
    . # . # .
    . . . . .
    # . . . #
    . # # # .
    """)

def on_received_string(receivedString):
    global current_state, state_start_time, beeped_too_long, fall_detected_time
    
    # If the emergency alarm is already active, ignore new states until caregiver presses A+B
    if alarm_active:
        return
        
    # If the state has actually changed
    if receivedString != current_state:
        current_state = receivedString
        state_start_time = control.millis() # Reset the state timer
        beeped_too_long = False             # Reset the beep flag
        
        # If they just entered a Fall state, mark the exact start timestamp
        if current_state == "F":
            fall_detected_time = control.millis()

radio.on_received_string(on_received_string)

# Caregiver reset mechanism
def on_button_pressed_ab():
    global alarm_active, current_state, state_start_time
    alarm_active = False
    music.stop_all_sounds()
    current_state = "R"                  # Reset back to empty room baseline
    state_start_time = control.millis()  # Reset timer
    basic.clear_screen()
input.on_button_pressed(Button.AB, on_button_pressed_ab)

def on_forever():
    global alarm_active, beeped_too_long
    
    # EMERGENCY STATE: Blaring siren until A+B is pressed
    if alarm_active:
        basic.show_icon(IconNames.NO)
        music.play_tone(880, music.beat(BeatFraction.HALF))
        music.play_tone(440, music.beat(BeatFraction.HALF))
        return

    # STATE 1: Empty Room
    if current_state == "R":
        basic.show_string("?")
        
    # STATE 2: Mid-Fall
    elif current_state == "M":
        basic.show_string("!!!")
        
    # STATE 3: Standing or Sitting Normal
    elif current_state == "S":
        normal_face.show_image(0)
        
        # Inactivity Check: Has the user been here too long?
        if (control.millis() - state_start_time > TOO_LONG_TIMEOUT) and not beeped_too_long:
            # Double beep 8 times
            for i in range(8):
                music.play_tone(600, 100)
                basic.pause(50)
                music.play_tone(600, 100)
                basic.pause(400) # Pause between double-beeps
            beeped_too_long = True
            
    # STATE 4: Fall detected (Grace Period)
    elif current_state == "F":
        basic.show_icon(IconNames.SAD) # Warning visual before the real alarm hits
        
        # If they remain fallen for more than 5000 milliseconds (5 seconds), lock down system
        if control.millis() - fall_detected_time > 5000:
            alarm_active = True

basic.forever(on_forever)