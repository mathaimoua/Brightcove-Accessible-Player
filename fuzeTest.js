// Transcript button code (iframe-safe, working side-by-side layout)
function transcriptButton() {
  // Create a container inside the player div to hold player and transcript side by side
  const innerWrapper = document.createElement("div");
  innerWrapper.className = "transcript-inner-wrapper";

  // Move all child nodes of currentDiv into innerWrapper
  while (currentDiv.firstChild) {
    innerWrapper.appendChild(currentDiv.firstChild);
  }
  currentDiv.appendChild(innerWrapper);

  // Create the transcript panel and append it inside the wrapper
  let transcriptPanel = document.createElement("div");
  transcriptPanel.setAttribute("id", `transcriptBox${seed}`);
  transcriptPanel.className = "transcript-side-panel transcript-hidden";

  // Add close (X) button inside the panel
  const closeButton = document.createElement("div");
  closeButton.innerHTML = 'x';
  closeButton.className = "transcript-close-button";
  closeButton.onclick = () => {
    viewingTranscript = false;
    transcriptPanel.classList.add("transcript-hidden");
    innerWrapper.classList.remove("transcript-visible");
  };
  transcriptPanel.appendChild(closeButton);

  // Add transcript text container
  const transcriptText = document.createElement("div");
  transcriptText.className = "transcript-text";
  transcriptPanel.appendChild(transcriptText);
  innerWrapper.appendChild(transcriptPanel);
  tBox = transcriptText;

  // Transcript toggle button
  const transcriptBtn = myPlayer.getChild('ControlBar').addChild('button', {
    controlText: myPlayer.localize("Transcript"),
    className: 'vjs-visible-text',
    clickHandler: function () {
      viewingTranscript = !viewingTranscript;
      transcriptPanel.classList.toggle("transcript-hidden", !viewingTranscript);
      innerWrapper.classList.toggle("transcript-visible", viewingTranscript);
    }
  });

  // Fetch transcript
  try {
    let tURL = myPlayer.mediainfo.transcripts[0].src.replace("http://", "https://");
    fetch(tURL)
      .then(response => response.text())
      .then(text => {
        tText = text;
        tBox.innerText = tText;
      })
      .catch(err => console.log("Transcript not populated", err));
  } catch (err) {
    console.log("Transcript not populated", err);
  }

  // Add layout styles to plugin CSS block
  style.innerHTML += `
    .transcript-inner-wrapper {
      display: flex;
      flex-direction: row;
      gap: 10px;
      width: 100%;
    }
    .transcript-inner-wrapper > .video-js {
      flex: 1 1 100%;
      transition: all 0.3s ease;
    }
    .transcript-inner-wrapper.transcript-visible > .video-js {
      flex: 1 1 60%;
    }
    .transcript-side-panel {
      flex: 1 1 40%;
      height: auto;
      background: rgba(0, 0, 0, 0.85);
      padding: 1em;
      overflow-y: auto;
      font-family: "3MCircular", Arial, sans-serif;
      font-size: 14px;
      color: #ffffff;
      border-left: 1px solid #555;
      pointer-events: auto;
      display: block;
    }
    .transcript-side-panel.transcript-hidden {
      display: none !important;
    }
    .transcript-side-panel::-webkit-scrollbar {
      width: 8px;
    }
    .transcript-side-panel::-webkit-scrollbar-thumb {
      background: #999;
      border-radius: 4px;
    }
    .transcript-close-button {
      position: absolute;
      top: 8px;
      right: 12px;
      font-size: 24px;
      color: #fff;
      cursor: pointer;
      background: none;
      border: none;
      font-weight: bold;
      line-height: 1;
    }
    .transcript-text {
      margin-top: 32px;
      white-space: pre-wrap;
    }
  `;
}
