videojs.registerPlugin('fuzePlayer', function() {
  var myPlayer = this //Our video player

  let originalID; // Original videoID we loaded with, this is used for switching back to viewing from described video
  let describedVideoID;
  let tText = "" // Our transcript text, will be used to populate tBox
  let watchingOriginalVideo = true; // Tracks if we're watching the original video or the described video
  let viewingTranscript = false; // Tracks if the user is currently viewing the transcript for the current video or not
  let firstPlay = true; // Flag for displaying playerdata once only so we don't show player info every time we hit "play"
  let playlistArray; // Used to store all videos in a playlist and grab the indexes of each video
  let extraButtons = false // Flag for adding back our default buttons (fullscreen, speed, cc) after the custom buttons.
  let tBox; // Transcript box div element to store the transcript text and show it through the Transcript button, hidden by default.
  let nextVideo; // Stores the ID of the video that is clicked on from the playlist to be played next.
  let currentDiv; // Temp variable to store the location of the videoplayer so we can place the tBox under it.

  console.log("Fuze plugin | 3 M's | updated @ 5/7/2025 12:23 pm") // Display date and time the plugin was last edited/published.

  // Our journal entries related to development of the plugin.
  const devLog = [
    "6-1-2024 - Run code on play instead of timed.",
    "1-21-2025 - Mutiple players support: Transcripts now tied to players by uniquely generated id's, helps with transcript button generating the div under the corresponding player.",
    "1-22-2025 - Added console log of mediainfo object for Fuze team dev work.",
    "1-23-2025 - Code organization for seeding, the currentDiv wasn't being created on time for transcriptBox to be placed.\n- Moved DVID assign to resetButtons() to help with data populating in order.\n- Removed Next button code as it no longer exists in player.\n- Removed console log of newDiv and currentDiv. Cleaned up unused code.\n- Fixed a bug where transcripts weren't changing through playlist video changes on first load.",
    "1-27-2025 - Only show myPlayer data on first play.",
    "2-17-2025 - Added additional checks to only render fullscreen and playbackrate buttons if they don't already exist.",
    "3-11-2025 - Changed font family for .no-js .vjs-menu .video-js .vjs-no-js classes.",
    "3-13-2025 - Updated css to change font family for all classes that start with video or vjs (marked !important)\n- Introduced functions (commented out) to detect all font families on page/plugin.\n- Changed devLog to const.\n- Added code for css styling through js (commented out).\n- Added fontFamily() as a function to grab font familiy usage on page/player.",
    "3-14-2025 - Font families for icons added back manually in css file. The icons were replaced with our css changes in 3-13.",
    "3-17-2025 - Added video-js and bc-style classes to css list to change font families for.\n- Added manual css font replacing.",
    "3-18-2025 - Updated CSS for manual class targeting for removal of unwanted fonts.",
    "3-19-2025 - Added manual css styling in JS within a timed function to overwrite anything coming from BC that may contain unwanted fonts.",
    "3-26-2025 - Updated css file.",
    "4-23-2025 - Removed replacing http:// with https:// for transcript retrieval, this was erroring out with the Fastly domain.\n- Revert back to https://, http:// brings security violations",
    "4-30-2025 - Brightcove has enforced HTTPS on the account, adding security to content delivery and fixing CORS issues.",
    "5-6-2025 - Transcript box now re-appears with new transcript loaded if user was currently viewing a transcript and clicks on a different video in the playlist.\n- Removed 'style' error on initial load related to tBox with try catch and null checks.",
    "5-7-2025 - Added screen reader capatability for transcripts with aria-live and focus.\n- Screen readers will now focus on the transcript divs when the transcript button is pressed.\n- When viewing a transcript and selecting a new playlist item, the screen reader will automatically switch to and focus on the new video's transcript.\n- Changed tBox aria-live to assertive instead of polite, polite would sometimes take too long to finish when switching videos.\n- Force playsinline so player doesn't play in fullscreen on mobile by default. This allows for accessing the plugin buttons on mobile.\n- Added comments and cleaned code."
  ]

  // Manual css styling (removing unwanted fonts)
  let style = document.createElement('style');
    style.innerHTML = `
      [class*="vjs-"], 
      [class*="video-js"], 
      [class*="bc-"], 
      .video-js,
      .vjs-modal-dialog,
      .vjs-modal-dialog-content,
      .vjs-menu-item,
      .vjs-menu-content,
      .vjs-time-tooltip,
      .vjs-mouse-display,
      .vjs-volume-tooltip,
      .vjs-text-track-display,
      .vjs-text-track,
      .vjs-text,
      .vjs-error-display,
      .vjs-dock-text,
      .vjs-playlist,
      .vjs-playlist-name,
      .vjs-playlist-description,
      .vjs-up-next-text,
      .vjs-next-overlay,
      .vjs-next-endscreen,
      .vjs-playlist-title-container,
      .vjs-playlist-duration,
      .vjs-playlist-now-playing-text,
      .vjs-title-bar,
      .vjs-title-bar-title,
      .vjs-title-bar-description,
      .vjs-errors-dialog,
      .vjs-errors-content-container,
      .vjs-errors-headline,
      .vjs-errors-message,
      .vjs-errors-details,
      .vjs-contextmenu-ui-menu,
      .vjs-player-info-modal {
          font-family: "3MCircular", Arial, sans-serif !important;
      }

      .vjs-icon-placeholder:before,
      .vjs-control:before,
      .vjs-button:before,
      .video-js .vjs-big-play-button .vjs-icon-placeholder:before,
      .vjs-menu-button-popup .vjs-menu .vjs-menu-content {
          font-family: "VideoJS", "vjs-icons" !important;
      }

      .vjs-error-display {
          font-family: "3MCircular", Arial, sans-serif !important;
      }

      .vjs-errors-dialog,
      .vjs-errors-content-container,
      .vjs-errors-headline,
      .vjs-errors-message,
      .vjs-errors-details,
      .vjs-errors-ok-button,
      .vjs-errors-timeout-button-container button {
          font-family: "3MCircular", Arial, sans-serif !important;
      }

      .vjs-next-endscreen,
      .vjs-next-overlay,
      .vjs-playlist,
      .vjs-playlist .vjs-playlist-name,
      .vjs-playlist .vjs-playlist-description,
      .vjs-playlist .vjs-up-next-text,
      .vjs-playlist .vjs-playlist-now-playing-text,
      .vjs-playlist .vjs-playlist-duration {
          font-family: "3MCircular", Arial, sans-serif !important;
      }

      .vjs-next-endscreen,
      .vjs-next-overlay,
      .vjs-playlist {
          font-family: "3MCircular", Arial, sans-serif !important;
      }

      @font-face {
          font-family: 'Helvetica';
          src: local('3MCircular');
      }

      .vjs-time-tooltip,
      .vjs-volume-tooltip,
      .vjs-menu .vjs-menu-content,
      .vjs-menu-item {
          font-family: "3MCircular", Arial, sans-serif !important;
      }
    `;

  // If viewing on a mobile device, make sure the video doens't play in fullscreen by default so custom buttons are still accessible. The user can still access fullscreen via the button.
  myPlayer.playsinline(true)

  // Generating random seed number for player uniqueness and placing transcript boxes to appropriate player.
  // This solves the issue of having multiple players on a single page and placing transcript boxes appropriately.
  function makeid(length) {
    let result = '';
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const charactersLength = characters.length;
    let counter = 0;
    while (counter < length) {
      result += characters.charAt(Math.floor(Math.random() * charactersLength));
      counter += 1;
    }
    return result;
  }

  // Random seed string for uniqueness
  let seed = makeid(Math.floor(Math.random() * 6)+3) // Random number 3-9 for length

  // Change the playerID to contain seed string, do this first otherwise transcriptBox and currentDiv errors out
  changeID = document.getElementById(myPlayer.id_) // Find the current player and its ID
  changeID.setAttribute("id", `myPlayerID${seed}`) // Assign the unique seed ID
  currentDiv = document.getElementById(`myPlayerID${seed}`) // After we change the ID of our div, make sure to store it so we know where to put the transcript for it later.

  setTimeout( function(){ // Delayed code, waits for data to be loaded before running, otherwise we may be loading data that doesn't exist yet
    originalID = myPlayer.mediainfo.id
    playlistArray = myPlayer.playlistMenu.items

    // Playlist Code - Happens when a playlist item is clicked, changing the current video.
    // Since this is delayed code leep in mind that the function below is added to each playlist item.
    myPlayer.on('playlistitem', function() { //When changing videos from playlist
      nextVideo = playlistArray[myPlayer.playlist.currentItem()] // Get index of video clicked

      tBox = document.getElementById(`transcriptBox${seed}`)
      // Try and check to see if it exists first otherwise it will throw error on initial load (doesn't harm anything but annoying)
      try{
        if (tBox.style != null){
          tBox.style.display = 'none' // Remove our current tBox if we're viewing a transcript already otherwise you'll see multiple transcripts
        }
      } catch(err){
        // Do nothing
      }

      myPlayer.catalog.getVideo(nextVideo.item.id, function(error, video) {
        myPlayer.catalog.load(video); // Load our video clicked
        setTimeout( function() { // Short Delay
          if (firstPlay == false){
            myPlayer.play()
          }
          originalID = myPlayer.mediainfo.id // The current video is now the original video since we switched videos.
          describedVideoID = myPlayer.mediainfo.custom_fields.described_video_id // Grab the described video of the new video
          watchingOriginalVideo = true; // We are watching a non-described video now that we clicked a playlist item to play.
          
          // Now that we have a new video loaded, we need to remove all player buttons to make room for the custom buttons
          setTimeout(function(){
            myPlayer.getChild('ControlBar').removeChild('FullscreenToggle')
            myPlayer.getChild('ControlBar').removeChild('PlaybackRateMenuButton')
            myPlayer.getChild('ControlBar').removeChild('dvButton')
            myPlayer.getChild('ControlBar').removeChild('Button')

            // Adding our custom buttons
            // If we don't use trycatch, it will crash our script and the original buttons won't get added back
            try {
              if ( describedVideoID ){ //Check for a described video
                dvButton()
              }
            }
            catch(err) {
              console.log("Error fetching described video", err)
            }
            try {
              if ( myPlayer.mediainfo.transcripts[0] && watchingOriginalVideo == true ){ // Only if we're not watching a described video
                transcriptButton()
              }
            }
            catch(err) {
              console.log("Error fetching transcript", "1",  err)
            }
            // Add our original player buttons back after the new one(s)
            myPlayer.getChild('ControlBar').addChild('PlaybackRateMenuButton')
            // myPlayer.getChild('ControlBar').addChild('PictureInPictureToggle') // We don't use the PIP button currently so this stays commented out
            myPlayer.getChild('ControlBar').addChild('FullscreenToggle')

            // This section relates to setting up the transcript and its div for the new current video.
            // The tbox seed changes when a different video is played so we'll fetch the new transcript after the new transcript button is rendered.
            tBox = document.getElementById(`transcriptBox${seed}`)
            if (viewingTranscript == true){ // Only perform the following 
              try{
                // Perform a standard get/fetch at the URL where the transcript is hosted.
                let tURL = myPlayer.mediainfo.transcripts[0].src // We no longer need to replace http:// BC has enforced HTTPS.
                fetch(tURL)
                  .then(function(response) {
                    response.text().then(function(text) {
                      tText = text // Set our global tText variable to the text of the current video's transcript
                      tBox = document.getElementById(`transcriptBox${seed}`) // Locate our player's transcript box
                      tBox.innerText = tText // Set the tBox's contents to be the transcript's text
                      tBox.setAttribute("aria-live", 'assertive') // Assertive text so the screen reader will stop speaking and read the text
                      tBox.focus() // Focus the new transcript box to start reading right away
                    })
                  })
                tBox.style.display = 'block' // Show the transcript box

              }
              catch(err){
                console.log("Transcript not populated", err)
              }
            }
            
          })
        }, 300)
        // videojs.log("new video id", myPlayer.mediainfo.id, "nextvideo", nextVideo)
      })
    });
    //End playlist code

    // Font family-related code. Displays all fonts being used by all elements on page, used to avoid using certain fonts. 
    // We have this inside a timed function to make sure all fonts are loaded before checking.
    function getAllFontFamilies(){
      const allElements = document.querySelectorAll('*')
      const fontFamilies = new Set();
      allElements.forEach(element => {
        const computedStyle = window.getComputedStyle(element)
        const fontFamily = computedStyle.getPropertyValue('font-family')
        if (fontFamily){
          fontFamilies.add(fontFamily.trim())
        }
      })
      return Array.from(fontFamilies)
    }

    function mapFontsToElements() {
      const fontMap = {}
      const allElements = document.querySelectorAll('*')
      allElements.forEach(element => {
        const computedStyle = window.getComputedStyle(element)
        const fontFamily = computedStyle.getPropertyValue('font-family').trim()

        if (!fontFamily) return;
        if (!fontMap[fontFamily]){
          fontMap[fontFamily] = []
        }
        let selector = element.tagName.toLowerCase()
        if (element.id){
          selector += `#${element.id}`;
        } else if (element.className) {
          selector += `.${element.className.replace(/\s+/g, '.'
          )}`
        }
        fontMap[fontFamily].push(selector)
      })
      return fontMap
    }

    // The actual command "fontFamilies()" to see font usage
    window.fontFamilies = function(){
      const fonts = getAllFontFamilies()
      console.log('All font-families used on this page:')
      fonts.forEach((font, index) => {
        console.log(`${index + 1}. ${font}`)
      })
      const fontElementMap = mapFontsToElements()
      // console.log('Font families and their elements:')
      for (const [font, elements] of Object.entries(fontElementMap)) {
        console.log(`Font: ${font}`)
        console.log(`Used by ${elements.length} elements, including:`)
        console.log(elements.slice(0, 7))
        console.log('---------')
      }
    }
    document.head.appendChild(style)
  }, 300)
  // End font-family code


  //Setting our JSON dictionaries for localization purposes
  let deJSON = 
  {
    "Described Video": "Beschriebenes Video",
    "Original Video": "Original Video",
    "Transcript": "Transkript",
    "Play": "Wiedergabe",
    "Pause": "Pause",
    "Replay": "Erneut abspielen",
    "Current Time": "Aktueller Zeitpunkt",
    "Duration": "Dauer",
    "Remaining Time": "Verbleibende Zeit",
    "Stream Type": "Streamtyp",
    "LIVE": "LIVE",
    "Loaded": "Geladen",
    "Progress": "Status",
    "Fullscreen": "Vollbild",
    "Exit Fullscreen": "Vollbildmodus beenden",
    "Mute": "Stumm schalten",
    "Unmute": "Ton einschalten",
    "Playback Rate": "Wiedergabegeschwindigkeit",
    "Subtitles": "Untertitel",
    "subtitles off": "Untertitel aus",
    "Captions": "Untertitel",
    "captions off": "Untertitel aus",
    "Chapters": "Kapitel",
    "You aborted the media playback": "Sie haben die Videowiedergabe abgebrochen.",
    "A network error caused the media download to fail part-way.": "Der Videodownload ist aufgrund eines Netzwerkfehlers fehlgeschlagen.",
    "The media could not be loaded, either because the server or network failed or because the format is not supported.": "Das Video konnte nicht geladen werden, da entweder ein Server- oder Netzwerkfehler auftrat oder das Format nicht unterstützt wird.",
    "The media playback was aborted due to a corruption problem or because the media used features your browser did not support.": "Die Videowiedergabe wurde entweder wegen eines Problems mit einem beschädigten Video oder wegen verwendeten Funktionen, die vom Browser nicht unterstützt werden, abgebrochen.",
    "No compatible source was found for this media.": "Für dieses Video wurde keine kompatible Quelle gefunden.",
    "Play Video": "Video abspielen",
    "Close": "Schließen",
    "Modal Window": "Modales Fenster",
    "This is a modal window": "Dies ist ein modales Fenster",
    "This modal can be closed by pressing the Escape key or activating the close button.": "Durch Drücken der Esc-Taste bzw. Betätigung der Schaltfläche \"Schließen\" wird dieses modale Fenster geschlossen.",
    ", opens captions settings dialog": ", öffnet Einstellungen für Untertitel",
    ", opens subtitles settings dialog": ", öffnet Einstellungen für Untertitel",
    ", selected": ", ausgewählt",
    "captions settings": "Untertiteleinstellungen",
    "subtitles settings": "Untertiteleinstellungen",
    "descriptions settings": "Einstellungen für Beschreibungen",
    "Close Modal Dialog": "Modales Fenster schließen",
    "Descriptions": "Beschreibungen",
    "descriptions off": "Beschreibungen aus",
    "The media is encrypted and we do not have the keys to decrypt it.": "Die Entschlüsselungsschlüssel für den verschlüsselten Medieninhalt sind nicht verfügbar.",
    ", opens descriptions settings dialog": ", öffnet Einstellungen für Beschreibungen",
    "Audio Track": "Tonspur",
    "Text": "Schrift",
    "White": "Weiß",
    "Black": "Schwarz",
    "Red": "Rot",
    "Green": "Grün",
    "Blue": "Blau",
    "Yellow": "Gelb",
    "Magenta": "Magenta",
    "Cyan": "Türkis",
    "Background": "Hintergrund",
    "Window": "Fenster",
    "Transparent": "Durchsichtig",
    "Semi-Transparent": "Halbdurchsichtig",
    "Opaque": "Undurchsichtig",
    "Font Size": "Schriftgröße",
    "Text Edge Style": "Textkantenstil",
    "None": "Kein",
    "Raised": "Erhoben",
    "Depressed": "Gedrückt",
    "Uniform": "Uniform",
    "Drop shadow": "Schlagschatten",
    "Font Family": "Schriftfamilie",
    "Proportional Sans-Serif": "Proportionale Sans-Serif",
    "Monospace Sans-Serif": "Monospace Sans-Serif",
    "Proportional Serif": "Proportionale Serif",
    "Monospace Serif": "Monospace Serif",
    "Casual": "Zwanglos",
    "Script": "Schreibschrift",
    "Small Caps": "Small-Caps",
    "Reset": "Zurücksetzen",
    "restore all settings to the default values": "Alle Einstellungen auf die Standardwerte zurücksetzen",
    "Done": "Fertig",
    "Caption Settings Dialog": "Einstellungsdialog für Untertitel",
    "Beginning of dialog window. Escape will cancel and close the window.": "Anfang des Dialogfensters. Esc bricht ab und schließt das Fenster.",
    "End of dialog window.": "Ende des Dialogfensters.",
    "Audio Player": "Audio-Player",
    "Video Player": "Video-Player",
    "Progress Bar": "Fortschrittsbalken",
    "progress bar timing: currentTime={1} duration={2}": "{1} von {2}",
    "Volume Level": "Lautstärke",
    "{1} is loading.": "{1} wird geladen.",
    "Seek to live, currently behind live": "Zur Live-Übertragung wechseln. Aktuell wird es nicht live abgespielt.",
    "Seek to live, currently playing live": "Zur Live-Übertragung wechseln. Es wird aktuell live abgespielt.",
    "Exit Picture-in-Picture": "Bild-im-Bild-Modus beenden",
    "Picture-in-Picture": "Bild-im-Bild-Modus",
    "No content": "Kein Inhalt",
    "Color": "Farbe",
    "Opacity": "Deckkraft",
    "Text Background": "Texthintergrund",
    "Caption Area Background": "Hintergrund des Untertitelbereichs",
    "Playing in Picture-in-Picture": "Wird im Bild-im-Bild-Modus wiedergegeben",
    "Skip forward {1} seconds": "{1} Sekunden vorwärts",
    "Skip backward {1} seconds": "{1} Sekunden zurück"
  }
  let esJSON = 
  {
    "Described Video": "Vídeo descrito",
    "Original Video": "Vídeo original",
    "Transcript": "Transcripción",
    "Play": "Reproducir",
    "Play Video": "Reproducir Vídeo",
    "Pause": "Pausa",
    "Current Time": "Tiempo reproducido",
    "Duration": "Duración total",
    "Remaining Time": "Tiempo restante",
    "Stream Type": "Tipo de secuencia",
    "LIVE": "DIRECTO",
    "Loaded": "Cargado",
    "Progress": "Progreso",
    "Fullscreen": "Pantalla completa",
    "Exit Fullscreen": "Pantalla no completa",
    "Mute": "Desactivar el sonido",
    "Unmute": "Activar el sonido",
    "Playback Rate": "Velocidad de reproducción",
    "Subtitles": "Subtítulos",
    "subtitles off": "Subtítulos desactivados",
    "Captions": "Subtítulos especiales",
    "captions off": "Subtítulos especiales desactivados",
    "Chapters": "Capítulos",
    "You aborted the media playback": "Ha interrumpido la reproducción del vídeo.",
    "A network error caused the media download to fail part-way.": "Un error de red ha interrumpido la descarga del vídeo.",
    "The media could not be loaded, either because the server or network failed or because the format is not supported.": "No se ha podido cargar el vídeo debido a un fallo de red o del servidor o porque el formato es incompatible.",
    "The media playback was aborted due to a corruption problem or because the media used features your browser did not support.": "La reproducción de vídeo se ha interrumpido por un problema de corrupción de datos o porque el vídeo precisa funciones que su navegador no ofrece.",
    "No compatible source was found for this media.": "No se ha encontrado ninguna fuente compatible con este vídeo.",
    "Audio Player": "Reproductor de audio",
    "Video Player": "Reproductor de video",
    "Replay": "Volver a reproducir",
    "Seek to live, currently behind live": "Buscar en vivo, actualmente demorado con respecto a la transmisión en vivo",
    "Seek to live, currently playing live": "Buscar en vivo, actualmente reproduciendo en vivo",
    "Progress Bar": "Barra de progreso",
    "progress bar timing: currentTime={1} duration={2}": "{1} de {2}",
    "Descriptions": "Descripciones",
    "descriptions off": "descripciones desactivadas",
    "Audio Track": "Pista de audio",
    "Volume Level": "Nivel de volumen",
    "The media is encrypted and we do not have the keys to decrypt it.": "El material audiovisual está cifrado y no tenemos las claves para descifrarlo.",
    "Close": "Cerrar",
    "Modal Window": "Ventana modal",
    "This is a modal window": "Esta es una ventana modal",
    "This modal can be closed by pressing the Escape key or activating the close button.": "Esta ventana modal puede cerrarse presionando la tecla Escape o activando el botón de cierre.",
    ", opens captions settings dialog": ", abre el diálogo de configuración de leyendas",
    ", opens subtitles settings dialog": ", abre el diálogo de configuración de subtítulos",
    ", selected": ", seleccionado",
    "Close Modal Dialog": "Cierra cuadro de diálogo modal",
    ", opens descriptions settings dialog": ", abre el diálogo de configuración de las descripciones",
    "captions settings": "configuración de leyendas",
    "subtitles settings": "configuración de subtítulos",
    "descriptions settings": "configuración de descripciones",
    "Text": "Texto",
    "White": "Blanco",
    "Black": "Negro",
    "Red": "Rojo",
    "Green": "Verde",
    "Blue": "Azul",
    "Yellow": "Amarillo",
    "Magenta": "Magenta",
    "Cyan": "Cian",
    "Background": "Fondo",
    "Window": "Ventana",
    "Transparent": "Transparente",
    "Semi-Transparent": "Semitransparente",
    "Opaque": "Opaca",
    "Font Size": "Tamaño de fuente",
    "Text Edge Style": "Estilo de borde del texto",
    "None": "Ninguno",
    "Raised": "En relieve",
    "Depressed": "Hundido",
    "Uniform": "Uniforme",
    "Drop shadow": "Sombra paralela",
    "Font Family": "Familia de fuente",
    "Proportional Sans-Serif": "Sans-Serif proporcional",
    "Monospace Sans-Serif": "Sans-Serif monoespacio",
    "Proportional Serif": "Serif proporcional",
    "Monospace Serif": "Serif monoespacio",
    "Casual": "Informal",
    "Script": "Cursiva",
    "Small Caps": "Minúsculas",
    "Reset": "Restablecer",
    "restore all settings to the default values": "restablece todas las configuraciones a los valores predeterminados",
    "Done": "Listo",
    "Caption Settings Dialog": "Diálogo de configuración de leyendas",
    "Beginning of dialog window. Escape will cancel and close the window.": "Comienzo de la ventana de diálogo. La tecla Escape cancelará la operación y cerrará la ventana.",
    "End of dialog window.": "Final de la ventana de diálogo.",
    "{1} is loading.": "{1} se está cargando.",
    "Exit Picture-in-Picture": "Salir de imagen sobre imagen",
    "Picture-in-Picture": "Imagen sobre imagen",
    "No content": "Sin contenido",
    "Color": "Color",
    "Opacity": "Opacidad",
    "Text Background": "Fondo del texto",
    "Caption Area Background": "Fondo del área de subtítulos",
    "Skip forward {1} seconds": "Avanza {1} segundos",
    "Skip backward {1} seconds": "Retrocede {1} segundos"
  }
  let frJSON = 
  {
    "Described Video": "Vidéo descriptive",
    "Original Video": "Vidéo originale",
    "Transcript": "Transcription",
    "Audio Player": "Lecteur audio",
    "Video Player": "Lecteur vidéo",
    "Play": "Lecture",
    "Pause": "Pause",
    "Replay": "Revoir",
    "Current Time": "Temps actuel",
    "Duration": "Durée",
    "Remaining Time": "Temps restant",
    "Stream Type": "Type de flux",
    "LIVE": "EN DIRECT",
    "Seek to live, currently behind live": "Rechercher le direct, actuellement après le direct",
    "Seek to live, currently playing live": "Rechercher le direct, le direct actuellement en cours de lecture",
    "Loaded": "Chargé",
    "Progress": "Progression",
    "Progress Bar": "Barre de progression",
    "progress bar timing: currentTime={1} duration={2}": "{1} de {2}",
    "Fullscreen": "Plein écran",
    "Exit Fullscreen": "Fenêtré",
    "Mute": "Mettre en sourdine",
    "Unmute": "Activer le son",
    "Playback Rate": "Vitesse de lecture",
    "Subtitles": "Sous-titres",
    "subtitles off": "Sous-titres désactivés",
    "Captions": "Sous-titres transcrits",
    "captions off": "Sous-titres transcrits désactivés",
    "Chapters": "Chapitres",
    "Descriptions": "Descriptions",
    "descriptions off": "descriptions désactivées",
    "Audio Track": "Piste audio",
    "Volume Level": "Niveau de volume",
    "You aborted the media playback": "Vous avez interrompu la lecture de la vidéo.",
    "A network error caused the media download to fail part-way.": "Une erreur de réseau a interrompu le téléchargement de la vidéo.",
    "The media could not be loaded, either because the server or network failed or because the format is not supported.": "Cette vidéo n'a pas pu être chargée, soit parce que le serveur ou le réseau a échoué ou parce que le format n'est pas reconnu.",
    "The media playback was aborted due to a corruption problem or because the media used features your browser did not support.": "La lecture de la vidéo a été interrompue à cause d'un problème de corruption ou parce que la vidéo utilise des fonctionnalités non prises en charge par votre navigateur.",
    "No compatible source was found for this media.": "Aucune source compatible n'a été trouvée pour cette vidéo.",
    "The media is encrypted and we do not have the keys to decrypt it.": "Le média est chiffré et nous n'avons pas les clés pour le déchiffrer.",
    "Play Video": "Lire la vidéo",
    "Close": "Fermer",
    "Close Modal Dialog": "Fermer la boîte de dialogue modale",
    "Modal Window": "Fenêtre modale",
    "This is a modal window": "Ceci est une fenêtre modale",
    "This modal can be closed by pressing the Escape key or activating the close button.": "Ce modal peut être fermé en appuyant sur la touche Échap ou activer le bouton de fermeture.",
    ", opens captions settings dialog": ", ouvrir les paramètres des sous-titres transcrits",
    ", opens subtitles settings dialog": ", ouvrir les paramètres des sous-titres",
    ", opens descriptions settings dialog": ", ouvrir les paramètres des descriptions",
    ", selected": ", sélectionné",
    "captions settings": "Paramètres des sous-titres transcrits",
    "subtitles settings": "Paramètres des sous-titres",
    "descriptions settings": "Paramètres des descriptions",
    "Text": "Texte",
    "White": "Blanc",
    "Black": "Noir",
    "Red": "Rouge",
    "Green": "Vert",
    "Blue": "Bleu",
    "Yellow": "Jaune",
    "Magenta": "Magenta",
    "Cyan": "Cyan",
    "Background": "Arrière-plan",
    "Window": "Fenêtre",
    "Transparent": "Transparent",
    "Semi-Transparent": "Semi-transparent",
    "Opaque": "Opaque",
    "Font Size": "Taille des caractères",
    "Text Edge Style": "Style des contours du texte",
    "None": "Aucun",
    "Raised": "Élevé",
    "Depressed": "Enfoncé",
    "Uniform": "Uniforme",
    "Drop shadow": "Ombre portée",
    "Font Family": "Famille de polices",
    "Proportional Sans-Serif": "Polices à chasse variable sans empattement (Proportional Sans-Serif)",
    "Monospace Sans-Serif": "Polices à chasse fixe sans empattement (Monospace Sans-Serif)",
    "Proportional Serif": "Polices à chasse variable avec empattement (Proportional Serif)",
    "Monospace Serif": "Polices à chasse fixe avec empattement (Monospace Serif)",
    "Casual": "Manuscrite",
    "Script": "Scripte",
    "Small Caps": "Petites capitales",
    "Reset": "Réinitialiser",
    "restore all settings to the default values": "Restaurer tous les paramètres aux valeurs par défaut",
    "Done": "Terminé",
    "Caption Settings Dialog": "Boîte de dialogue des paramètres des sous-titres transcrits",
    "Beginning of dialog window. Escape will cancel and close the window.": "Début de la fenêtre de dialogue. La touche d'échappement annulera et fermera la fenêtre.",
    "End of dialog window.": "Fin de la fenêtre de dialogue.",
    "Exit Picture-in-Picture": "Quitter le mode image dans l'image",
    "Picture-in-Picture": "Image dans l'image",
    "{1} is loading.": "{1} en cours de chargement.",
    "No content": "Aucun contenu",
    "Color": "Couleur",
    "Opacity": "Opacité",
    "Text Background": "Arrière-plan du texte",
    "Caption Area Background": "Arrière-plan de la zone de sous-titre",
    "Skip backward {1} seconds": "Reculer de {1} secondes",
    "Skip forward {1} seconds": "Avancer de {1} secondes"
  }

  videojs.addLanguage('de', deJSON);
  videojs.addLanguage('es', esJSON);
  videojs.addLanguage('fr', frJSON);
  // End localization code

  // Used for HTML DOM placement of our transcript box, placing it under the video player
  function insertAfter(newNode, refNode){
    refNode.parentNode.insertBefore(newNode, refNode.nextSibling);
   }

  // Remove buttons for reordering if we don't remove these, our custome button will appear at the end. We'll add these back at the bottom
  myPlayer.getChild('ControlBar').removeChild('FullscreenToggle')
  myPlayer.getChild('ControlBar').removeChild('PlaybackRateMenuButton')

  const Component = videojs.getComponent('Button');

  class MyComponent extends Component {
    constructor(player, options) {
      super(player, options);
    }
  }

  videojs.registerComponent('dvButton', MyComponent);
  
  // Described/Original video button
  function dvButton(){
    myPlayer.getChild('controlBar').addChild('dvButton', {
      text: 'Described Video',
      controlText: 'Described Video',
      className: 'vjs-visible-text',
      clickHandler: function(event) {
        this.addClass('dvButton')
        // Load and play video based on what's already loaded
        if ( watchingOriginalVideo == true ) { // If we have the original video loaded and we click the button, load the described video
          myPlayer.catalog.getVideo(describedVideoID, function(error, video) {
            setTimeout( function(){
              myPlayer.catalog.load(video);
              myPlayer.play();
            }, 200)
          })
          this.controlText(myPlayer.localize("Original Video"))  // Change our button text
          watchingOriginalVideo = false; // Flip the switch so we know what we're currently watching
        }
        else {  // If we have the described video loaded and we click the button, load the original video
          myPlayer.catalog.getVideo(originalID, function(error, video) {
            setTimeout( function(){
              myPlayer.catalog.load(video);
              myPlayer.play();
            }, 200)
          })
          this.controlText(myPlayer.localize("Described Video")) // Change our button text
          watchingOriginalVideo = true; // Flip the switch so we know what we're currently watching
        }
      }
    })
  }

  // Transcript button code
  function transcriptButton(){
    // Create our transcriptBox div to add transcript text to
    let newDiv = document.createElement("div");
    newDiv.setAttribute("aria-live", "assertive")
    newDiv.setAttribute("id", `transcriptBox${seed}`)
    newDiv.classList.add("transcriptBox")
    try{
      insertAfter(newDiv, currentDiv)
      tBox = document.getElementById(`transcriptBox${seed}`)
      tBox.style.display = 'none' 
    }
    catch(err){
      console.log("Error placing transcript box", err)
    }
    
    //The button itself
    const transcriptButton = myPlayer.getChild('ControlBar').addChild('button', {
      controlText: myPlayer.localize("Transcript"),
      className: 'vjs-visible-text',
      clickHandler: function(event) { // What the button does upon being clicked
        if  ( viewingTranscript ){ // If we can already see the transcript, hide the transcript div
          tBox = document.getElementById(`transcriptBox${seed}`)
          tBox.style.display = 'none'
          viewingTranscript = false;
        }
        else { // If we're not viewing the transcript, show the transcript div
          tBox = document.getElementById(`transcriptBox${seed}`)
          tBox.style.display = 'block'
          tBox.focus()
          viewingTranscript = true;
        }
      }
    })
    // Check the transcript URL linked and retrieve the text
    try{
      // let tURL = myPlayer.mediainfo.transcripts[0].src.replace("http://", "https://") // Make transcript secure, otherwise we error
      let tURL = myPlayer.mediainfo.transcripts[0].src // We no longer need to replace http:// BC has enforced HTTPS
      fetch(tURL)
        .then(function(response) {
          response.text().then(function(text) {
            tText = text 
            tBox = document.getElementById(`transcriptBox${seed}`)
            tBox.innerText = tText
          })
        })
    }
    catch(err){
      console.log("Transcript not populated", err)
    }
  }

  // Function to display the dev logs defined above.
  window.devLog = function() {
    for (x in devLog) {
      console.log(devLog[x])
    }
  }

  // This function is called whenever the video plays, we want to conditionally check for certain things depending on first load and if certain buttons already exist
  function resetButtons(){
    // Only remove the extra buttons if there isn't a DV Button or a transcript button, this is to prepare space for them.
    if ( !myPlayer.getChild('ControlBar').getChild('dvButton') || !myPlayer.getChild('ControlBar').getChild('Button') ){
      myPlayer.getChild('ControlBar').removeChild('FullscreenToggle')
      myPlayer.getChild('ControlBar').removeChild('PlaybackRateMenuButton')
      extraButtons = false;
    }
      // If we don't use trycatch, it will crash our script and the original buttons won't get added back
      try {
        if ( myPlayer.mediainfo.custom_fields.described_video_id){ // Check for a described video
          if ( !myPlayer.getChild('ControlBar').getChild('dvButton') ){ // Only add the DV Button if it doesn't exist already
            // Set the described video ID here, it should be populated by the time the code gets here
            describedVideoID = myPlayer.mediainfo.custom_fields.described_video_id
            dvButton()
          }
        }
      }
      catch(err) {
        console.log("Error fetching described video", err)
      }
  
      try {
        if ( myPlayer.mediainfo.transcripts[0] ){ // Check for a transcript (the first one found)
          if ( !myPlayer.getChild('ControlBar').getChild('Button') ){ // Only add the transcript button if it doesn't exist already
            transcriptButton()
          }
        }
      }
      catch(err) {
        if (watchingOriginalVideo == true){ // Only throw an error if we're watching the original, described videos won't have transcripts
          console.log("Error fetching transcript", "3", err)
        }
      }
      // If we removed our extra buttons earlier, add them back after the DV and transcript buttons.
      // Additionally, only add the PlaybackRate and Fullscreen buttons if they don't already exist. These were getting duplicated for some reason during testing.
      if ( extraButtons == false ){
        //Add our buttons back after the new one(s)
        if ( !myPlayer.getChild('ControlBar').getChild('PlaybackRateMenuButton')){
          myPlayer.getChild('ControlBar').addChild('PlaybackRateMenuButton')
        }
        if ( !myPlayer.getChild('ControlBar').getChild('FullscreenToggle')){
          myPlayer.getChild('ControlBar').addChild('FullscreenToggle')
        }
        extraButtons = true
      }
  }

  // Function that runs any time the player starts to play. This assures that we have the transcript buttons and described video buttons.
  myPlayer.on('play', ()=>{
    if (firstPlay == true){
      console.log(myPlayer.mediainfo) // Show mediainfo on play
    }
    firstPlay = false
    resetButtons()
  })
  
})
