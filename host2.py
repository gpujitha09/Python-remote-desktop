import socketio
import pyautogui
import base64
import io
import threading
import time
import socket

sio = socketio.Client()

SERVER_URL = "http://192.168.1.3:3005"   # THIS IS ALREADY SET UP TO FIND YOUR MAIN PC!

@sio.event
def connect():
    print("Connected to server")
    machine_name = socket.gethostname()
    sio.emit("host", {"id": machine_name})

screen_width, screen_height = pyautogui.size()

@sio.event
def remote_control(data):
    if "x" in data and "y" in data:
        real_x = int(data["x"] * screen_width)
        real_y = int(data["y"] * screen_height)
        
        if data["type"] == "move":
            pyautogui.moveTo(real_x, real_y, _pause=False)
        elif data["type"] == "click":
            pyautogui.click(real_x, real_y)
    elif data["type"] == "click":
        pyautogui.click()

def send_screen():
    while True:
        screenshot = pyautogui.screenshot()

        buffer = io.BytesIO()
        screenshot.save(buffer, format="JPEG")

        img_str = base64.b64encode(buffer.getvalue()).decode()

        sio.emit("screen_share", {"image": img_str})

        time.sleep(0.1)

sio.connect(SERVER_URL)

# start screen sharing
threading.Thread(target=send_screen).start()

sio.wait()
