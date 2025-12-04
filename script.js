document.addEventListener("DOMContentLoaded", () => {

  // ----------------------
  // PAGE ELEMENTS
  // ----------------------
  const calendarPage = document.getElementById("calendarPage");
  const exercisePage = document.getElementById("exercisePage");
  const targetPage = document.getElementById("targetPage");
  const cameraPage = document.getElementById("cameraPage");
  
  const counterText = document.getElementById("counterText");
  
  let selectedExercise = "";
  let exerciseDate = "";
  let targetCount = 0;
  
  let video, canvas, ctx;
  let detector;
  let count = 0;
  
  // Knee hug states
  let leftUp = false;
  let rightUp = false;
  
  // Long jump state
  let inAir = false;
  
  // Plank state
  let plankTimer = 0;
  let plankActive = false;
  
  // ----------------------
  // BUTTON HANDLERS
  // ----------------------
  document.getElementById("btnContinue").onclick = () => {
    exerciseDate = document.getElementById("selectDate").value;
    if (!exerciseDate) return alert("Select a date!");
    calendarPage.style.display = "none";
    exercisePage.style.display = "block";
  };
  
  document.getElementById("btnBack1").onclick = () => {
    exercisePage.style.display = "none";
    calendarPage.style.display = "block";
  };
  
  document.getElementById("btnBack2").onclick = () => {
    targetPage.style.display = "none";
    exercisePage.style.display = "block";
  };
  
  document.getElementById("btnChair").onclick = () => selectExercise("squat");
  document.getElementById("btnKneeHug").onclick = () => selectExercise("kneehug");
  document.getElementById("btnLongJump").onclick = () => selectExercise("longjump");
  document.getElementById("btnPlank").onclick = () => selectExercise("plank");
  
  function selectExercise(name) {
    selectedExercise = name;
    targetPage.style.display = "block";
    exercisePage.style.display = "none";
  
    document.getElementById("exerciseTitle").innerText =
      "Enter Target for: " + name.toUpperCase();
  }
  
  document.getElementById("btnStart").onclick = startExercise;
  document.getElementById("btnStop").onclick = stopExercise;
  
  // ----------------------
  // START EXERCISE
  // ----------------------
  async function startExercise() {
    targetCount = parseInt(document.getElementById("targetInput").value);
  
    if (isNaN(targetCount) || targetCount <= 0) {
      return alert("Enter a valid target!");
    }
  
    targetPage.style.display = "none";
    cameraPage.style.display = "block";
  
    video = document.getElementById("video");
    canvas = document.getElementById("output");
    ctx = canvas.getContext("2d");
  
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" }
    });
  
    video.srcObject = stream;
    await video.play();
  
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
  
    detector = await poseDetection.createDetector(
      poseDetection.SupportedModels.MoveNet,
      { modelType: "SinglePose.Lightning" }
    );
  
    count = 0;
    counterText.innerText = "Count: " + count;
  
    plankTimer = 0;
    plankActive = false;
  
    detectPose();
  }
  
  // ----------------------
  // POSE LOOP
  // ----------------------
  async function detectPose() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  
    const poses = await detector.estimatePoses(video);
    if (poses.length > 0) {
      const k = poses[0].keypoints;
  
      if (selectedExercise === "squat") runSquat(k);
      if (selectedExercise === "kneehug") runKneeHug(k);
      if (selectedExercise === "longjump") runLongJump(k);
      if (selectedExercise === "plank") runPlank(k);
    }
  
    requestAnimationFrame(detectPose);
  }
  
  // ----------------------
  // CHAIR SQUAT
  // ----------------------
  let squatState = "up";
  
  function runSquat(kp) {
    const hip = kp[11];
    const knee = kp[13];
    const ankle = kp[15];
  
    if (hip.score > 0.5 && knee.score > 0.5 && ankle.score > 0.5) {
      const angle = calculateAngle(hip, knee, ankle);
  
      if (angle < 120 && squatState === "up") squatState = "down";
      if (angle > 150 && squatState === "down") {
        squatState = "up";
        increaseCount();
      }
    }
  }
  
  // ----------------------
  // KNEE HUG (LEFT + RIGHT)
  // ----------------------
  function runKneeHug(kp) {
    const lh = kp[11], lk = kp[13];
    const rh = kp[12], rk = kp[14];
  
    // LEFT
    if (lk.y < lh.y) {
      if (!leftUp) {
        leftUp = true;
        increaseCount();
      }
    } else leftUp = false;
  
    // RIGHT
    if (rk.y < rh.y) {
      if (!rightUp) {
        rightUp = true;
        increaseCount();
      }
    } else rightUp = false;
  }
  
  // ----------------------
  // LONG JUMP
  // ----------------------
  function runLongJump(kp) {
    const la = kp[15];
    const ra = kp[16];
  
    // Feet in air
    if (la.y < canvas.height * 0.6 && ra.y < canvas.height * 0.6) {
      if (!inAir) inAir = true;
    } else {
      if (inAir) {
        inAir = false;
        increaseCount();
      }
    }
  }
  
  // ----------------------
  // PLANK
  // ----------------------
  function runPlank(kp) {
    const shoulder = kp[11];
    const hip = kp[23];
    const ankle = kp[27];
  
    if (!shoulder.score || !hip.score || !ankle.score) return;
  
    const angle = calculateAngle(shoulder, hip, ankle);
  
    if (angle > 150) plankActive = true;
    else plankActive = false;
  
    if (plankActive) {
      plankTimer++;
      counterText.innerText = "Time: " + plankTimer + " sec";
  
      if (plankTimer >= targetCount) {
        alert("Plank Complete!");
        stopExercise();
      }
    }
  }
  
  // ----------------------
  // INCREASE COUNT
  // ----------------------
  function increaseCount() {
    count++;
    counterText.innerText = "Count: " + count;
    saveRecord(selectedExercise, count);
  
    if (count >= targetCount) {
      alert("Target Completed!");
      stopExercise();
    }
  }
  
  // ----------------------
  // SAVE RECORD
  // ----------------------
  function saveRecord(exercise, currentCount) {
    let records = JSON.parse(localStorage.getItem("exerciseRecords") || "{}");
  
    if (!records[exerciseDate]) records[exerciseDate] = {};
    records[exerciseDate][exercise] = {
      target: targetCount,
      completed: currentCount
    };
  
    localStorage.setItem("exerciseRecords", JSON.stringify(records));
  }
  
  // ----------------------
  // STOP EXERCISE
  // ----------------------
  function stopExercise() {
    if (video?.srcObject) {
      video.srcObject.getTracks().forEach(t => t.stop());
    }
    cameraPage.style.display = "none";
    location.reload();
  }
  
  // ----------------------
  // UTIL – ANGLE
  // ----------------------
  function calculateAngle(a, b, c) {
    const ang =
      Math.atan2(c.y - b.y, c.x - b.x) -
      Math.atan2(a.y - b.y, a.x - b.x);
  
    let deg = ang * (180 / Math.PI);
    if (deg < 0) deg += 360;
    return deg;
  }
  
  }); // END DOMContentLoaded
  