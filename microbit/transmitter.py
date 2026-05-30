cmd = ""
# Set up radio group (Make sure both micro:bits use the exact same group number)
radio.set_group(24)

def on_forever():
    global cmd
    # Read the data sent from p5.js
    cmd = serial.read_string()
    # If p5.js sent something, broadcast it immediately via radio
    if len(cmd) > 0:
        radio.send_string(cmd)
basic.forever(on_forever)
