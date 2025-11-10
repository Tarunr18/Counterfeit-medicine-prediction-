import React, { useEffect, useState, useRef } from 'react';

const MedicineReminderWidget = ({ darkMode }) => {
  const [morningBeforeBreakfastTime, setMorningBeforeBreakfastTime] = useState('08:00');
  const [morningAfterBreakfastTime, setMorningAfterBreakfastTime] = useState('09:00');
  const [afternoonBeforeLunchTime, setAfternoonBeforeLunchTime] = useState('12:00');
  const [afternoonAfterLunchTime, setAfternoonAfterLunchTime] = useState('13:00');
  const [nightBeforeDinnerTime, setNightBeforeDinnerTime] = useState('20:00');
  const [nightAfterDinnerTime, setNightAfterDinnerTime] = useState('21:00');
  const [morningBeforeBreakfastMedicine, setMorningBeforeBreakfastMedicine] = useState('');
  const [morningAfterBreakfastMedicine, setMorningAfterBreakfastMedicine] = useState('');
  const [afternoonBeforeLunchMedicine, setAfternoonBeforeLunchMedicine] = useState('');
  const [afternoonAfterLunchMedicine, setAfternoonAfterLunchMedicine] = useState('');
  const [nightBeforeDinnerMedicine, setNightBeforeDinnerMedicine] = useState('');
  const [nightAfterDinnerMedicine, setNightAfterDinnerMedicine] = useState('');
  const [reminders, setReminders] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [audioContext, setAudioContext] = useState(null);
  const [audioInitialized, setAudioInitialized] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false); // Track if audio is enabled
  
  // Refs to store timeout IDs for cleanup
  const timeoutRefs = useRef({});

  // Initialize audio context on component mount
  useEffect(() => {
    initializeAudioContext();
    
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        console.log(`Notification permission: ${permission}`);
      });
    }
    
    // Load reminders from localStorage
    const savedReminders = localStorage.getItem('medicineReminders');
    if (savedReminders) {
      try {
        const parsedReminders = JSON.parse(savedReminders);
        setReminders(parsedReminders);
        // Reschedule notifications for saved reminders
        parsedReminders.forEach(reminder => {
          if (reminder.morningBeforeBreakfast.medicine) {
            scheduleNotifications(reminder, 'morningBeforeBreakfast');
          }
          if (reminder.morningAfterBreakfast.medicine) {
            scheduleNotifications(reminder, 'morningAfterBreakfast');
          }
          if (reminder.afternoonBeforeLunch.medicine) {
            scheduleNotifications(reminder, 'afternoonBeforeLunch');
          }
          if (reminder.afternoonAfterLunch.medicine) {
            scheduleNotifications(reminder, 'afternoonAfterLunch');
          }
          if (reminder.nightBeforeDinner.medicine) {
            scheduleNotifications(reminder, 'nightBeforeDinner');
          }
          if (reminder.nightAfterDinner.medicine) {
            scheduleNotifications(reminder, 'nightAfterDinner');
          }
        });
      } catch (error) {
        console.error("Error parsing saved reminders:", error);
      }
    }
    
    // Setup user interaction listener to enable audio
    const enableAudioOnInteraction = () => {
      if (!audioEnabled && audioContext) {
        enableAudio();
        // Remove event listeners after first interaction
        document.removeEventListener('click', enableAudioOnInteraction);
        document.removeEventListener('touchstart', enableAudioOnInteraction);
        document.removeEventListener('keydown', enableAudioOnInteraction);
      }
    };
    
    // Add event listeners for user interaction
    document.addEventListener('click', enableAudioOnInteraction);
    document.addEventListener('touchstart', enableAudioOnInteraction);
    document.addEventListener('keydown', enableAudioOnInteraction);
    
    // Cleanup on unmount
    return () => {
      // Clear all scheduled timeouts
      Object.values(timeoutRefs.current).forEach(timeoutId => {
        clearTimeout(timeoutId);
      });
      
      // Remove event listeners
      document.removeEventListener('click', enableAudioOnInteraction);
      document.removeEventListener('touchstart', enableAudioOnInteraction);
      document.removeEventListener('keydown', enableAudioOnInteraction);
    };
  }, []);

  // Save reminders to localStorage whenever they change
  useEffect(() => {
    if (reminders.length > 0) {
      localStorage.setItem('medicineReminders', JSON.stringify(reminders));
    }
  }, [reminders]);

  // Initialize audio context
  const initializeAudioContext = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContext();
      setAudioContext(ctx);
      setAudioInitialized(true);
      console.log("Audio context initialized");
    } catch (error) {
      console.error("Error initializing audio context:", error);
    }
  };

  // Enable audio function
  const enableAudio = () => {
    if (audioContext) {
      audioContext.resume().then(() => {
        console.log("Audio context resumed");
        setAudioEnabled(true);
        
        // Create a silent audio to unlock the audio context
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        gainNode.gain.value = 0.001; // Very low volume
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.001);
        
        console.log("Audio enabled successfully");
      }).catch(error => {
        console.error("Error resuming audio context:", error);
      });
    }
  };

  // Function to play alarm sound for 5 seconds
  const playAlarm = () => {
    console.log("Attempting to play alarm");
    
    // Check if audio is enabled
    if (!audioEnabled) {
      console.log("Audio not yet enabled by user interaction");
      // Try to enable audio first
      enableAudio();
      // Show notification instead
      showNotificationFallback();
      return;
    }
    
    // Try using Web Audio API first
    try {
      const ctx = audioContext || (window.AudioContext || window.webkitAudioContext);
      
      if (!ctx) {
        console.error("Audio context not available");
        // Fallback to HTML5 Audio if Web Audio API is not available
        playHTMLAudioAlarm();
        return;
      }
      
      // Make sure the audio context is resumed
      if (ctx.state === 'suspended') {
        console.log("Resuming suspended audio context");
        ctx.resume().then(() => {
          createAndPlayBeep(ctx);
        }).catch(error => {
          console.error("Error resuming audio context:", error);
          playHTMLAudioAlarm();
        });
      } else {
        createAndPlayBeep(ctx);
      }
    } catch (error) {
      console.error("Error playing alarm with Web Audio API:", error);
      // Fallback to HTML5 Audio
      playHTMLAudioAlarm();
    }
  };

  // Fallback notification when audio can't be played
  const showNotificationFallback = () => {
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('Medicine Reminder', {
          body: 'Time to take your medicine! (Audio could not be played automatically)',
          icon: '/medicine-icon.png',
          requireInteraction: true,
          silent: false,
          tag: 'medicine-reminder',
          badge: '/medicine-badge.png',
          renotify: true
        });
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') {
            new Notification('Medicine Reminder', {
              body: 'Time to take your medicine! (Audio could not be played automatically)',
              icon: '/medicine-icon.png',
              requireInteraction: true,
              silent: false,
              tag: 'medicine-reminder',
              badge: '/medicine-badge.png',
              renotify: true
            });
          }
        });
      }
    }
    
    // Also try to use the browser's built-in alert as a last resort
    alert('Time to take your medicine!');
  };

  // Helper function to create and play beep using Web Audio API
  const createAndPlayBeep = (ctx) => {
    try {
      console.log("Creating beep with Web Audio API");
      
      // Create oscillator for alarm sound
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      // Use square wave for more alarming sound
      oscillator.type = 'square';
      // Higher frequency for more alarming sound
      oscillator.frequency.value = 1200; // Higher pitch
      
      // Set volume
      gainNode.gain.value = 0.5; // Slightly higher volume
      
      // Create a beeping pattern (on/off/on/off)
      const now = ctx.currentTime;
      
      // Beep pattern: beep for 0.3s, silence for 0.2s, beep for 0.3s, silence for 0.2s, repeat
      gainNode.gain.setValueAtTime(0.5, now);
      gainNode.gain.setValueAtTime(0, now + 0.3); // 0.3 seconds of beep
      gainNode.gain.setValueAtTime(0.5, now + 0.5); // 0.2 seconds of silence
      gainNode.gain.setValueAtTime(0, now + 0.8); // 0.3 seconds of beep
      gainNode.gain.setValueAtTime(0.5, now + 1.0); // 0.2 seconds of silence
      
      // Continue pattern for 5 seconds
      gainNode.gain.setValueAtTime(0.5, now + 1.2);
      gainNode.gain.setValueAtTime(0, now + 1.5);
      gainNode.gain.setValueAtTime(0.5, now + 1.7);
      gainNode.gain.setValueAtTime(0, now + 2.0);
      gainNode.gain.setValueAtTime(0.5, now + 2.2);
      gainNode.gain.setValueAtTime(0, now + 2.5);
      gainNode.gain.setValueAtTime(0.5, now + 2.7);
      gainNode.gain.setValueAtTime(0, now + 3.0);
      gainNode.gain.setValueAtTime(0.5, now + 3.2);
      gainNode.gain.setValueAtTime(0, now + 3.5);
      gainNode.gain.setValueAtTime(0.5, now + 3.7);
      gainNode.gain.setValueAtTime(0, now + 4.0);
      gainNode.gain.setValueAtTime(0.5, now + 4.2);
      gainNode.gain.setValueAtTime(0, now + 4.5);
      gainNode.gain.setValueAtTime(0.5, now + 4.7);
      gainNode.gain.setValueAtTime(0, now + 5.0);
      
      oscillator.start(now);
      
      // Stop after 5 seconds
      setTimeout(() => {
        try {
          oscillator.stop();
          console.log("Alarm stopped after 5 seconds");
        } catch (e) {
          console.error("Error stopping oscillator:", e);
        }
      }, 5000);
      
      console.log("Alarm is playing with Web Audio API");
    } catch (error) {
      console.error("Error creating beep with Web Audio API:", error);
      playHTMLAudioAlarm();
    }
  };

  // Fallback function using HTML5 Audio
  const playHTMLAudioAlarm = () => {
    try {
      console.log("Attempting to play alarm with HTML5 Audio");
      
      // Create an audio element
      const audio = new Audio();
      
      // Use a simple beep sound - create a data URL for a beep
      // This is a 1000Hz sine wave beep for 0.5 seconds
      const sampleRate = 44100;
      const duration = 0.5; // seconds
      const frequency = 1000; // Hz
      const amplitude = 0.5;
      
      // Generate PCM data
      const numSamples = Math.floor(sampleRate * duration);
      const buffer = new ArrayBuffer(44 + numSamples * 2);
      const view = new DataView(buffer);
      
      // WAV header
      const writeString = (offset, string) => {
        for (let i = 0; i < string.length; i++) {
          view.setUint8(offset + i, string.charCodeAt(i));
        }
      };
      
      writeString(0, 'RIFF');
      view.setUint32(4, 36 + numSamples * 2, true);
      writeString(8, 'WAVE');
      writeString(12, 'fmt ');
      view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
      view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
      view.setUint16(22, 1, true); // NumChannels (1 for mono)
      view.setUint32(24, sampleRate, true); // SampleRate
      view.setUint32(28, sampleRate * 2, true); // ByteRate
      view.setUint16(32, 2, true); // BlockAlign
      view.setUint16(34, 16, true); // BitsPerSample
      writeString(36, 'data');
      view.setUint32(40, numSamples * 2, true); // Subchunk2Size
      
      // Write PCM data
      let offset = 44;
      for (let i = 0; i < numSamples; i++) {
        const sample = Math.sin(2 * Math.PI * frequency * i / sampleRate) * amplitude;
        view.setInt16(offset, sample * 32767, true);
        offset += 2;
      }
      
      // Create blob and URL
      const blob = new Blob([buffer], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      
      audio.src = url;
      audio.loop = true;
      
      // Play the beep
      const playPromise = audio.play();
      
      if (playPromise !== undefined) {
        playPromise.then(() => {
          console.log("HTML Audio alarm is playing");
          // Stop after 5 seconds
          setTimeout(() => {
            audio.pause();
            audio.currentTime = 0;
            URL.revokeObjectURL(url);
            console.log("HTML Audio alarm stopped after 5 seconds");
          }, 5000);
        }).catch(error => {
          console.error("Error playing HTML audio:", error);
          // Final fallback: try to use the browser's built-in notification sound
          if ('Notification' in window && Notification.permission === 'granted') {
            // The notification itself might have a sound
            new Notification('Medicine Reminder', {
              body: 'Time to take your medicine!',
              silent: false // Ensure sound is not silenced
            });
          }
        });
      }
    } catch (error) {
      console.error("Error with HTML audio fallback:", error);
    }
  };

  // Test alarm immediately
  const testAlarmImmediately = () => {
    console.log("Testing alarm immediately");
    playAlarm();
  };

  // Save reminder
  const saveReminder = () => {
    // Check if at least one medicine is entered
    if (!morningBeforeBreakfastMedicine && !morningAfterBreakfastMedicine && 
        !afternoonBeforeLunchMedicine && !afternoonAfterLunchMedicine &&
        !nightBeforeDinnerMedicine && !nightAfterDinnerMedicine) {
      alert('Please enter at least one medicine');
      return;
    }

    const newReminder = {
      id: Date.now(),
      morningBeforeBreakfast: {
        time: morningBeforeBreakfastTime,
        medicine: morningBeforeBreakfastMedicine
      },
      morningAfterBreakfast: {
        time: morningAfterBreakfastTime,
        medicine: morningAfterBreakfastMedicine
      },
      afternoonBeforeLunch: {
        time: afternoonBeforeLunchTime,
        medicine: afternoonBeforeLunchMedicine
      },
      afternoonAfterLunch: {
        time: afternoonAfterLunchTime,
        medicine: afternoonAfterLunchMedicine
      },
      nightBeforeDinner: {
        time: nightBeforeDinnerTime,
        medicine: nightBeforeDinnerMedicine
      },
      nightAfterDinner: {
        time: nightAfterDinnerTime,
        medicine: nightAfterDinnerMedicine
      }
    };

    setReminders(prevReminders => [...prevReminders, newReminder]);
    
    // Schedule notifications for each time that has medicine
    if (morningBeforeBreakfastMedicine) {
      scheduleNotifications(newReminder, 'morningBeforeBreakfast');
    }
    if (morningAfterBreakfastMedicine) {
      scheduleNotifications(newReminder, 'morningAfterBreakfast');
    }
    if (afternoonBeforeLunchMedicine) {
      scheduleNotifications(newReminder, 'afternoonBeforeLunch');
    }
    if (afternoonAfterLunchMedicine) {
      scheduleNotifications(newReminder, 'afternoonAfterLunch');
    }
    if (nightBeforeDinnerMedicine) {
      scheduleNotifications(newReminder, 'nightBeforeDinner');
    }
    if (nightAfterDinnerMedicine) {
      scheduleNotifications(newReminder, 'nightAfterDinner');
    }
    
    // Reset form
    setMorningBeforeBreakfastTime('08:00');
    setMorningAfterBreakfastTime('09:00');
    setAfternoonBeforeLunchTime('12:00');
    setAfternoonAfterLunchTime('13:00');
    setNightBeforeDinnerTime('20:00');
    setNightAfterDinnerTime('21:00');
    setMorningBeforeBreakfastMedicine('');
    setMorningAfterBreakfastMedicine('');
    setAfternoonBeforeLunchMedicine('');
    setAfternoonAfterLunchMedicine('');
    setNightBeforeDinnerMedicine('');
    setNightAfterDinnerMedicine('');
    setShowForm(false);
  };

  // Schedule notifications
  const scheduleNotifications = (reminder, timeType) => {
    const now = new Date();
    let timeString;
    
    switch(timeType) {
      case 'morningBeforeBreakfast':
        timeString = reminder.morningBeforeBreakfast.time;
        break;
      case 'morningAfterBreakfast':
        timeString = reminder.morningAfterBreakfast.time;
        break;
      case 'afternoonBeforeLunch':
        timeString = reminder.afternoonBeforeLunch.time;
        break;
      case 'afternoonAfterLunch':
        timeString = reminder.afternoonAfterLunch.time;
        break;
      case 'nightBeforeDinner':
        timeString = reminder.nightBeforeDinner.time;
        break;
      case 'nightAfterDinner':
        timeString = reminder.nightAfterDinner.time;
        break;
      default:
        return;
    }
    
    // Get the time parts
    const [hours, minutes] = timeString.split(':').map(Number);
    
    // Create a date object for today at the specified time
    const notificationDateTime = new Date();
    notificationDateTime.setHours(hours, minutes, 0, 0);
    
    // If the time has already passed today, schedule for tomorrow
    if (notificationDateTime <= now) {
      notificationDateTime.setDate(notificationDateTime.getDate() + 1);
    }
    
    const delay = notificationDateTime - now;
    
    console.log(`Scheduling notification for ${timeString} in ${delay}ms`);
    
    // Clear any existing timeout for this reminder and time type
    const timeoutKey = `${reminder.id}-${timeType}`;
    if (timeoutRefs.current[timeoutKey]) {
      clearTimeout(timeoutRefs.current[timeoutKey]);
    }
    
    // Schedule the notification
    const timeoutId = setTimeout(() => {
      console.log(`Triggering notification for ${timeString}`);
      triggerNotification(reminder, timeType);
      // Schedule the next occurrence
      scheduleNotifications(reminder, timeType);
    }, delay);
    
    // Store the timeout ID for cleanup
    timeoutRefs.current[timeoutKey] = timeoutId;
  };

  // Trigger notification
  const triggerNotification = (reminder, timeType) => {
    let medicineName;
    let timeOfDay;
    
    switch(timeType) {
      case 'morningBeforeBreakfast':
        medicineName = reminder.morningBeforeBreakfast.medicine;
        timeOfDay = 'morning before breakfast';
        break;
      case 'morningAfterBreakfast':
        medicineName = reminder.morningAfterBreakfast.medicine;
        timeOfDay = 'morning after breakfast';
        break;
      case 'afternoonBeforeLunch':
        medicineName = reminder.afternoonBeforeLunch.medicine;
        timeOfDay = 'afternoon before lunch';
        break;
      case 'afternoonAfterLunch':
        medicineName = reminder.afternoonAfterLunch.medicine;
        timeOfDay = 'afternoon after lunch';
        break;
      case 'nightBeforeDinner':
        medicineName = reminder.nightBeforeDinner.medicine;
        timeOfDay = 'night before dinner';
        break;
      case 'nightAfterDinner':
        medicineName = reminder.nightAfterDinner.medicine;
        timeOfDay = 'night after dinner';
        break;
      default:
        return;
    }
    
    console.log(`Time to take ${medicineName} (${timeOfDay})!`);
    
    // Play alarm sound for 5 seconds
    playAlarm();
    
    // Show browser notification
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        const notification = new Notification('Medicine Reminder', {
          body: `Time to take ${medicineName} (${timeOfDay})!`,
          icon: '/medicine-icon.png',
          requireInteraction: true,
          silent: false,
          tag: 'medicine-reminder',
          badge: '/medicine-badge.png',
          renotify: true
        });
        
        // Also log to console for debugging
        console.log(`Notification sent: Time to take ${medicineName} (${timeOfDay})!`);
        
        // Play sound again when notification is clicked
        notification.onclick = () => {
          playAlarm();
          notification.close();
          window.focus();
        };
        
        // Auto-close after 10 seconds if not interacted with
        setTimeout(() => {
          if (notification.close) {
            notification.close();
          }
        }, 10000);
      } catch (error) {
        console.error("Error showing notification:", error);
        // Fallback to alert if notification fails
        alert(`Time to take ${medicineName} (${timeOfDay})!`);
      }
    } else {
      // Fallback to alert if notifications are not available
      alert(`Time to take ${medicineName} (${timeOfDay})!`);
    }
  };

  // Delete reminder
  const deleteReminder = (id) => {
    // Clear all timeouts for this reminder
    Object.keys(timeoutRefs.current).forEach(key => {
      if (key.startsWith(`${id}-`)) {
        clearTimeout(timeoutRefs.current[key]);
        delete timeoutRefs.current[key];
      }
    });
    
    setReminders(prevReminders => prevReminders.filter(reminder => reminder.id !== id));
    
    // Also remove from localStorage
    const savedReminders = localStorage.getItem('medicineReminders');
    if (savedReminders) {
      try {
        const parsedReminders = JSON.parse(savedReminders);
        const updatedReminders = parsedReminders.filter(reminder => reminder.id !== id);
        localStorage.setItem('medicineReminders', JSON.stringify(updatedReminders));
      } catch (error) {
        console.error("Error updating saved reminders:", error);
      }
    }
  };

  // Format time for display
  const formatTime = (time) => {
    try {
      const [hours, minutes] = time.split(':');
      const hour = parseInt(hours);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const displayHour = hour % 12 || 12;
      return `${displayHour}:${minutes} ${ampm}`;
    } catch (error) {
      console.error("Error formatting time:", error);
      return time;
    }
  };

  // Increment time (hours or minutes) - Changed to increment minutes by 1
  const incrementTime = (timeType, part) => {
    try {
      let time;
      switch(timeType) {
        case 'morningBeforeBreakfast':
          time = morningBeforeBreakfastTime;
          break;
        case 'morningAfterBreakfast':
          time = morningAfterBreakfastTime;
          break;
        case 'afternoonBeforeLunch':
          time = afternoonBeforeLunchTime;
          break;
        case 'afternoonAfterLunch':
          time = afternoonAfterLunchTime;
          break;
        case 'nightBeforeDinner':
          time = nightBeforeDinnerTime;
          break;
        case 'nightAfterDinner':
          time = nightAfterDinnerTime;
          break;
        default:
          return;
      }
      
      const [hours, minutes] = time.split(':').map(Number);
      if (part === 'hours') {
        const newHours = (hours + 1) % 24;
        const newTime = `${newHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
        switch(timeType) {
          case 'morningBeforeBreakfast':
            setMorningBeforeBreakfastTime(newTime);
            break;
          case 'morningAfterBreakfast':
            setMorningAfterBreakfastTime(newTime);
            break;
          case 'afternoonBeforeLunch':
            setAfternoonBeforeLunchTime(newTime);
            break;
          case 'afternoonAfterLunch':
            setAfternoonAfterLunchTime(newTime);
            break;
          case 'nightBeforeDinner':
            setNightBeforeDinnerTime(newTime);
            break;
          case 'nightAfterDinner':
            setNightAfterDinnerTime(newTime);
            break;
        }
      } else {
        // Changed from 5 to 1 to allow individual minutes
        const newMinutes = (minutes + 1) % 60;
        const newTime = `${hours.toString().padStart(2, '0')}:${newMinutes.toString().padStart(2, '0')}`;
        switch(timeType) {
          case 'morningBeforeBreakfast':
            setMorningBeforeBreakfastTime(newTime);
            break;
          case 'morningAfterBreakfast':
            setMorningAfterBreakfastTime(newTime);
            break;
          case 'afternoonBeforeLunch':
            setAfternoonBeforeLunchTime(newTime);
            break;
          case 'afternoonAfterLunch':
            setAfternoonAfterLunchTime(newTime);
            break;
          case 'nightBeforeDinner':
            setNightBeforeDinnerTime(newTime);
            break;
          case 'nightAfterDinner':
            setNightAfterDinnerTime(newTime);
            break;
        }
      }
    } catch (error) {
      console.error("Error incrementing time:", error);
    }
  };

  // Decrement time (hours or minutes) - Changed to decrement minutes by 1
  const decrementTime = (timeType, part) => {
    try {
      let time;
      switch(timeType) {
        case 'morningBeforeBreakfast':
          time = morningBeforeBreakfastTime;
          break;
        case 'morningAfterBreakfast':
          time = morningAfterBreakfastTime;
          break;
        case 'afternoonBeforeLunch':
          time = afternoonBeforeLunchTime;
          break;
        case 'afternoonAfterLunch':
          time = afternoonAfterLunchTime;
          break;
        case 'nightBeforeDinner':
          time = nightBeforeDinnerTime;
          break;
        case 'nightAfterDinner':
          time = nightAfterDinnerTime;
          break;
        default:
          return;
      }
      
      const [hours, minutes] = time.split(':').map(Number);
      if (part === 'hours') {
        const newHours = (hours - 1 + 24) % 24;
        const newTime = `${newHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
        switch(timeType) {
          case 'morningBeforeBreakfast':
            setMorningBeforeBreakfastTime(newTime);
            break;
          case 'morningAfterBreakfast':
            setMorningAfterBreakfastTime(newTime);
            break;
          case 'afternoonBeforeLunch':
            setAfternoonBeforeLunchTime(newTime);
            break;
          case 'afternoonAfterLunch':
            setAfternoonAfterLunchTime(newTime);
            break;
          case 'nightBeforeDinner':
            setNightBeforeDinnerTime(newTime);
            break;
          case 'nightAfterDinner':
            setNightAfterDinnerTime(newTime);
            break;
        }
      } else {
        // Changed from 5 to 1 to allow individual minutes
        const newMinutes = (minutes - 1 + 60) % 60;
        const newTime = `${hours.toString().padStart(2, '0')}:${newMinutes.toString().padStart(2, '0')}`;
        switch(timeType) {
          case 'morningBeforeBreakfast':
            setMorningBeforeBreakfastTime(newTime);
            break;
          case 'morningAfterBreakfast':
            setMorningAfterBreakfastTime(newTime);
            break;
          case 'afternoonBeforeLunch':
            setAfternoonBeforeLunchTime(newTime);
            break;
          case 'afternoonAfterLunch':
            setAfternoonAfterLunchTime(newTime);
            break;
          case 'nightBeforeDinner':
            setNightBeforeDinnerTime(newTime);
            break;
          case 'nightAfterDinner':
            setNightAfterDinnerTime(newTime);
            break;
        }
      }
    } catch (error) {
      console.error("Error decrementing time:", error);
    }
  };

  // Styles
  const widgetStyle = {
    background: darkMode ? '#1a202c' : '#f9f9f9',
    borderRadius: '12px',
    padding: '20px',
    margin: '20px 0',
    color: darkMode ? '#e2e8f0' : '#000',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
  };

  const headerStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '15px',
    paddingBottom: '10px',
    borderBottom: darkMode ? '1px solid #2d3748' : '1px solid #e2e8f0'
  };

  const titleStyle = {
    margin: 0,
    color: darkMode ? '#e2e8f0' : '#2d3748',
    fontSize: '1.2rem'
  };

  const toggleBtnStyle = {
    background: showForm ? '#e53e3e' : '#38a169',
    color: 'white',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: 'bold'
  };

  const formStyle = {
    marginTop: '15px',
    padding: '15px',
    background: darkMode ? '#2d3748' : 'white',
    borderRadius: '8px',
    border: darkMode ? '1px solid #4a5568' : '1px solid #e2e8f0'
  };

  const inputGroupStyle = {
    marginBottom: '15px'
  };

  const labelStyle = {
    display: 'block',
    marginBottom: '5px',
    fontWeight: 'bold',
    color: darkMode ? '#cbd5e0' : '#4a5568'
  };

  const inputStyle = {
    width: '100%',
    padding: '10px',
    border: darkMode ? '1px solid #4a5568' : '1px solid #e2e8f0',
    borderRadius: '6px',
    fontSize: '14px',
    background: darkMode ? '#1a202c' : 'white',
    color: darkMode ? '#e2e8f0' : '#000'
  };

  const timePickerStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  };

  const timePartStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '5px'
  };

  const timeDisplayStyle = {
    background: darkMode ? '#1a202c' : '#f0f0f0',
    padding: '8px 12px',
    borderRadius: '6px',
    minWidth: '40px',
    textAlign: 'center',
    fontWeight: 'bold',
    color: darkMode ? '#e2e8f0' : '#000'
  };

  const arrowBtnStyle = {
    background: darkMode ? '#4a5568' : '#e0e0e0',
    border: 'none',
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '16px',
    color: darkMode ? '#e2e8f0' : '#000'
  };

  const colonStyle = {
    fontSize: '16px',
    fontWeight: 'bold',
    margin: '0 5px',
    color: darkMode ? '#e2e8f0' : '#000'
  };

  const buttonGroupStyle = {
    display: 'flex',
    gap: '10px',
    marginTop: '15px'
  };

  const saveBtnStyle = {
    background: '#38a169',
    color: 'white',
    border: 'none',
    padding: '10px 15px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: 'bold',
    flex: 1
  };

  const testAlarmBtnStyle = {
    background: '#e53e3e',
    color: 'white',
    border: 'none',
    padding: '10px 15px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: 'bold',
    flex: 1
  };

  const remindersListStyle = {
    marginTop: '20px'
  };

  const remindersTitleStyle = {
    marginBottom: '10px',
    color: darkMode ? '#cbd5e0' : '#2d3748',
    fontSize: '1rem'
  };

  const reminderItemStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px',
    marginBottom: '10px',
    background: darkMode ? '#2d3748' : 'white',
    borderRadius: '8px',
    border: darkMode ? '1px solid #4a5568' : '1px solid #e2e8f0'
  };

  const reminderInfoStyle = {
    flex: 1
  };

  const deleteBtnStyle = {
    background: '#e53e3e',
    color: 'white',
    border: 'none',
    padding: '6px 10px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px'
  };

  const timeSectionStyle = {
    marginBottom: '20px',
    padding: '15px',
    background: darkMode ? '#2d3748' : '#f0f0f0',
    borderRadius: '8px'
  };

  const timeSectionTitleStyle = {
    margin: '0 0 10px 0',
    color: darkMode ? '#e2e8f0' : '#2d3748',
    fontSize: '1rem',
    fontWeight: 'bold'
  };

  return (
    <div
      id="medicine-reminder-widget"
      className={`mt-5 rounded-xl shadow-lg border ${
        darkMode
          ? 'bg-gray-800/60 border-gray-700 text-gray-100'
          : 'bg-white/80 border-gray-200 text-gray-800'
      }`}
    >
      <div className={`flex items-center justify-between mb-4 px-5 pt-4 pb-3 border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
        <h3 className={`m-0 text-xl font-bold ${darkMode ? 'text-gray-100' : 'text-gray-900'}`}>Medicine Reminder</h3>
        <button
          onClick={() => setShowForm(!showForm)}
          className={`px-4 py-2 rounded-md font-semibold transition-colors ${
            showForm
              ? darkMode
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-red-500 hover:bg-red-600 text-white'
              : darkMode
              ? 'bg-green-600 hover:bg-green-500 text-white'
              : 'bg-green-500 hover:bg-green-600 text-white'
          }`}
        >
          {showForm ? 'Close' : 'Add Reminder'}
        </button>
      </div>

      {showForm && (
        <div className={`mx-5 mb-4 rounded-lg p-4 border ${
          darkMode ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'
        }`}>
          {/* Morning Before Breakfast Section */}
          <div style={timeSectionStyle}>
            <h4 style={timeSectionTitleStyle}>Morning - Before Breakfast</h4>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Medicine:</label>
              <input
                type="text"
                value={morningBeforeBreakfastMedicine}
                onChange={(e) => setMorningBeforeBreakfastMedicine(e.target.value)}
                placeholder="Enter medicine name"
                style={inputStyle}
              />
            </div>
            <div style={timePickerStyle}>
                <div style={timePartStyle}>
                  <button 
                    onClick={() => decrementTime('morningBeforeBreakfast', 'hours')}
                    style={arrowBtnStyle}
                  >
                    -
                  </button>
                  <div style={timeDisplayStyle}>{morningBeforeBreakfastTime.split(':')[0]}</div>
                  <button 
                    onClick={() => incrementTime('morningBeforeBreakfast', 'hours')}
                    style={arrowBtnStyle}
                  >
                    +
                  </button>
                </div>
                <div style={colonStyle}>:</div>
                <div style={timePartStyle}>
                  <button 
                    onClick={() => decrementTime('morningBeforeBreakfast', 'minutes')}
                    style={arrowBtnStyle}
                  >
                    -
                  </button>
                  <div style={timeDisplayStyle}>{morningBeforeBreakfastTime.split(':')[1]}</div>
                  <button 
                    onClick={() => incrementTime('morningBeforeBreakfast', 'minutes')}
                    style={arrowBtnStyle}
                  >
                    +
                  </button>
                </div>
            </div>
          </div>

          {/* Morning After Breakfast Section */}
          <div style={timeSectionStyle}>
            <h4 style={timeSectionTitleStyle}>Morning - After Breakfast</h4>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Medicine:</label>
              <input
                type="text"
                value={morningAfterBreakfastMedicine}
                onChange={(e) => setMorningAfterBreakfastMedicine(e.target.value)}
                placeholder="Enter medicine name"
                style={inputStyle}
              />
            </div>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Time:</label>
              <div style={timePickerStyle}>
                <div style={timePartStyle}>
                  <button 
                    onClick={() => decrementTime('morningAfterBreakfast', 'hours')}
                    style={arrowBtnStyle}
                  >
                    -
                  </button>
                  <div style={timeDisplayStyle}>{morningAfterBreakfastTime.split(':')[0]}</div>
                  <button 
                    onClick={() => incrementTime('morningAfterBreakfast', 'hours')}
                    style={arrowBtnStyle}
                  >
                    +
                  </button>
                </div>
                <div style={colonStyle}>:</div>
                <div style={timePartStyle}>
                  <button 
                    onClick={() => decrementTime('morningAfterBreakfast', 'minutes')}
                    style={arrowBtnStyle}
                  >
                    -
                  </button>
                  <div style={timeDisplayStyle}>{morningAfterBreakfastTime.split(':')[1]}</div>
                  <button 
                    onClick={() => incrementTime('morningAfterBreakfast', 'minutes')}
                    style={arrowBtnStyle}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Afternoon Before Lunch Section */}
          <div style={timeSectionStyle}>
            <h4 style={timeSectionTitleStyle}>Afternoon - Before Lunch</h4>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Medicine:</label>
              <input
                type="text"
                value={afternoonBeforeLunchMedicine}
                onChange={(e) => setAfternoonBeforeLunchMedicine(e.target.value)}
                placeholder="Enter medicine name"
                style={inputStyle}
              />
            </div>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Time:</label>
              <div style={timePickerStyle}>
                <div style={timePartStyle}>
                  <button 
                    onClick={() => decrementTime('afternoonBeforeLunch', 'hours')}
                    style={arrowBtnStyle}
                  >
                    -
                  </button>
                  <div style={timeDisplayStyle}>{afternoonBeforeLunchTime.split(':')[0]}</div>
                  <button 
                    onClick={() => incrementTime('afternoonBeforeLunch', 'hours')}
                    style={arrowBtnStyle}
                  >
                    +
                  </button>
                </div>
                <div style={colonStyle}>:</div>
                <div style={timePartStyle}>
                  <button 
                    onClick={() => decrementTime('afternoonBeforeLunch', 'minutes')}
                    style={arrowBtnStyle}
                  >
                    -
                  </button>
                  <div style={timeDisplayStyle}>{afternoonBeforeLunchTime.split(':')[1]}</div>
                  <button 
                    onClick={() => incrementTime('afternoonBeforeLunch', 'minutes')}
                    style={arrowBtnStyle}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Afternoon After Lunch Section */}
          <div style={timeSectionStyle}>
            <h4 style={timeSectionTitleStyle}>Afternoon - After Lunch</h4>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Medicine:</label>
              <input
                type="text"
                value={afternoonAfterLunchMedicine}
                onChange={(e) => setAfternoonAfterLunchMedicine(e.target.value)}
                placeholder="Enter medicine name"
                style={inputStyle}
              />
            </div>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Time:</label>
              <div style={timePickerStyle}>
                <div style={timePartStyle}>
                  <button 
                    onClick={() => decrementTime('afternoonAfterLunch', 'hours')}
                    style={arrowBtnStyle}
                  >
                    -
                  </button>
                  <div style={timeDisplayStyle}>{afternoonAfterLunchTime.split(':')[0]}</div>
                  <button 
                    onClick={() => incrementTime('afternoonAfterLunch', 'hours')}
                    style={arrowBtnStyle}
                  >
                    +
                  </button>
                </div>
                <div style={colonStyle}>:</div>
                <div style={timePartStyle}>
                  <button 
                    onClick={() => decrementTime('afternoonAfterLunch', 'minutes')}
                    style={arrowBtnStyle}
                  >
                    -
                  </button>
                  <div style={timeDisplayStyle}>{afternoonAfterLunchTime.split(':')[1]}</div>
                  <button 
                    onClick={() => incrementTime('afternoonAfterLunch', 'minutes')}
                    style={arrowBtnStyle}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Night Before Dinner Section */}
          <div style={timeSectionStyle}>
            <h4 style={timeSectionTitleStyle}>Night - Before Dinner</h4>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Medicine:</label>
              <input
                type="text"
                value={nightBeforeDinnerMedicine}
                onChange={(e) => setNightBeforeDinnerMedicine(e.target.value)}
                placeholder="Enter medicine name"
                style={inputStyle}
              />
            </div>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Time:</label>
              <div style={timePickerStyle}>
                <div style={timePartStyle}>
                  <button 
                    onClick={() => decrementTime('nightBeforeDinner', 'hours')}
                    style={arrowBtnStyle}
                  >
                    -
                  </button>
                  <div style={timeDisplayStyle}>{nightBeforeDinnerTime.split(':')[0]}</div>
                  <button 
                    onClick={() => incrementTime('nightBeforeDinner', 'hours')}
                    style={arrowBtnStyle}
                  >
                    +
                  </button>
                </div>
                <div style={colonStyle}>:</div>
                <div style={timePartStyle}>
                  <button 
                    onClick={() => decrementTime('nightBeforeDinner', 'minutes')}
                    style={arrowBtnStyle}
                  >
                    -
                  </button>
                  <div style={timeDisplayStyle}>{nightBeforeDinnerTime.split(':')[1]}</div>
                  <button 
                    onClick={() => incrementTime('nightBeforeDinner', 'minutes')}
                    style={arrowBtnStyle}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Night After Dinner Section */}
          <div style={timeSectionStyle}>
            <h4 style={timeSectionTitleStyle}>Night - After Dinner</h4>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Medicine:</label>
              <input
                type="text"
                value={nightAfterDinnerMedicine}
                onChange={(e) => setNightAfterDinnerMedicine(e.target.value)}
                placeholder="Enter medicine name"
                style={inputStyle}
              />
            </div>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Time:</label>
              <div style={timePickerStyle}>
                <div style={timePartStyle}>
                  <button 
                    onClick={() => decrementTime('nightAfterDinner', 'hours')}
                    style={arrowBtnStyle}
                  >
                    -
                  </button>
                  <div style={timeDisplayStyle}>{nightAfterDinnerTime.split(':')[0]}</div>
                  <button 
                    onClick={() => incrementTime('nightAfterDinner', 'hours')}
                    style={arrowBtnStyle}
                  >
                    +
                  </button>
                </div>
                <div style={colonStyle}>:</div>
                <div style={timePartStyle}>
                  <button 
                    onClick={() => decrementTime('nightAfterDinner', 'minutes')}
                    style={arrowBtnStyle}
                  >
                    -
                  </button>
                  <div style={timeDisplayStyle}>{nightAfterDinnerTime.split(':')[1]}</div>
                  <button 
                    onClick={() => incrementTime('nightAfterDinner', 'minutes')}
                    style={arrowBtnStyle}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div style={buttonGroupStyle}>
            <button onClick={saveReminder} style={saveBtnStyle}>
              Set Reminder
            </button>
            <button onClick={testAlarmImmediately} style={testAlarmBtnStyle}>
              Test Alarm Sound
            </button>
          </div>
        </div>
      )}

      {/* Display existing reminders */}
      {reminders.length > 0 && (
        <div className="px-5 pb-5">
          <h4 className={`mb-2 ${darkMode ? 'text-gray-200' : 'text-gray-800'} text-base font-semibold`}>Active Reminders:</h4>
          {reminders.map(reminder => (
            <div
              key={reminder.id}
              className={`flex items-center justify-between p-3 mb-2 rounded-lg border ${
                darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
              }`}
            >
              <div className="text-sm space-y-1">
                {reminder.morningBeforeBreakfast.medicine && (
                  <p>Morning Before Breakfast: {reminder.morningBeforeBreakfast.medicine} at {formatTime(reminder.morningBeforeBreakfast.time)}</p>
                )}
                {reminder.morningAfterBreakfast.medicine && (
                  <p>Morning After Breakfast: {reminder.morningAfterBreakfast.medicine} at {formatTime(reminder.morningAfterBreakfast.time)}</p>
                )}
                {reminder.afternoonBeforeLunch.medicine && (
                  <p>Afternoon Before Lunch: {reminder.afternoonBeforeLunch.medicine} at {formatTime(reminder.afternoonBeforeLunch.time)}</p>
                )}
                {reminder.afternoonAfterLunch.medicine && (
                  <p>Afternoon After Lunch: {reminder.afternoonAfterLunch.medicine} at {formatTime(reminder.afternoonAfterLunch.time)}</p>
                )}
                {reminder.nightBeforeDinner.medicine && (
                  <p>Night Before Dinner: {reminder.nightBeforeDinner.medicine} at {formatTime(reminder.nightBeforeDinner.time)}</p>
                )}
                {reminder.nightAfterDinner.medicine && (
                  <p>Night After Dinner: {reminder.nightAfterDinner.medicine} at {formatTime(reminder.nightAfterDinner.time)}</p>
                )}
              </div>
              <button
                onClick={() => deleteReminder(reminder.id)}
                className={`ml-3 px-3 py-1.5 rounded-md font-semibold transition-colors ${
                  darkMode ? 'bg-red-600 hover:bg-red-500 text-white' : 'bg-red-500 hover:bg-red-600 text-white'
                }`}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MedicineReminderWidget;