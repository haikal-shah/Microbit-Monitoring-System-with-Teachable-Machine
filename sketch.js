// ==========================================
// 1. YOUR TEACHABLE MACHINE LINK
// ==========================================
let imageModelURL = 'https://teachablemachine.withgoogle.com/models/[model]/';

// System Variables
let video;
let classifier;
let currentLabel = "Loading AI...";
let confidence = 0.0;
let port;
let connectBtn;
let lastSentCmd = ""; // Prevents spamming the serial port
let modelLoaded = false;

function setup() {
  createCanvas(640, 520);
  
  // Set up WebCam
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  // Set up Serial connection
  port = createSerial();
  
  // Create a button to connect to the Micro:bit
  connectBtn = createButton('Connect to Sender Micro:bit');
  connectBtn.position(10, 490);
  connectBtn.mousePressed(connectMicrobit);
  
  // Start loading the model asynchronously (Renamed to avoid p5 conflict)
  initAI();
}

function draw() {
  background(30);
  
  // Draw the video
  image(video, 0, 0, 640, 480);
  
  // Draw labels and UI
  fill(255);
  textSize(24);
  textAlign(CENTER);
  
  if (!port.opened()) {
    text("Please click 'Connect' to link the Micro:bit", width / 2, 40);
  } else {
    text("System Active: " + currentLabel + " (" + nf(confidence * 100, 2, 1) + "%)", width / 2, 40);
    text("Sending Command: [" + lastSentCmd + "]", width / 2, 510);
  }
}

// --------------------------------------------------
// AI LOGIC
// --------------------------------------------------

// Renamed from loadModel to initAI to fix the conflict
async function initAI() {
  classifier = await tmPose.load(imageModelURL + 'model.json', imageModelURL + 'metadata.json');
  modelLoaded = true;
  classifyPose(); // Kick off the classification loop
}

async function classifyPose() {
  if (!modelLoaded) return;
  
  // 1. STRICTER CAMERA CHECK (readyState 4 means fully loaded and playing)
  if (video.elt.readyState !== 4) {
    currentLabel = "Warming up camera...";
    window.requestAnimationFrame(classifyPose);
    return; 
  }

  try {
    // 2. We got past the camera, now attempt the AI math
    const { pose, posenetOutput } = await classifier.estimatePose(video.elt);

    if (posenetOutput) {
      const prediction = await classifier.predict(posenetOutput);

      let topProb = 0;
      let topClass = "";
      for (let i = 0; i < prediction.length; i++) {
        if (prediction[i].probability > topProb) {
          topProb = prediction[i].probability;
          topClass = prediction[i].className;
        }
      }

      currentLabel = topClass;
      confidence = topProb;

      if (confidence > 0.85 && port.opened()) {
        let cmdToSend = "";
        if (currentLabel === "Room") cmdToSend = "R";
        else if (currentLabel === "Standing" || currentLabel === "Sitting") cmdToSend = "S";
        else if (currentLabel === "MidFall") cmdToSend = "M";
        else if (currentLabel === "Fall") cmdToSend = "F";

        if (cmdToSend !== "" && cmdToSend !== lastSentCmd) {
          port.write(cmdToSend);
          lastSentCmd = cmdToSend;
          console.log("Sent via Serial: " + cmdToSend);
        }
      }
    } else {
      currentLabel = "Searching for person...";
      confidence = 0.0;
    }
  } catch (err) {
    // 3. If it crashes, put it on the screen so we know!
    currentLabel = "CRASH: Check console";
    console.error("AI Error caught: ", err);
  }

  window.requestAnimationFrame(classifyPose);
}

// --------------------------------------------------
// SERIAL LOGIC
// --------------------------------------------------
function connectMicrobit() {
  if (!port.opened()) {
    port.open(115200); 
  } else {
    port.close();
  }
}