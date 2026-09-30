import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Mic, MicOff, ChevronLeft, ChevronRight, Send, Clock, CheckCircle, AlertCircle } from "lucide-react";
import api, { getErrorMessage } from "../api";
import { getSession } from "../session";
import questions from "../data/questions";

const Quiz = () => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState(questions.map(() => ({ audioBlob: null, transcription: "" })));
  const [isRecording, setIsRecording] = useState(false);
  const [processing, setProcessing] = useState(false); // transcribing the latest recording
  const [submitting, setSubmitting] = useState(false);
  const [timer, setTimer] = useState(0);
  const [audioPlayback, setAudioPlayback] = useState(null);
  const [showPatientDataModal, setShowPatientDataModal] = useState(false);
  const [checkingData, setCheckingData] = useState(true);
  const [checkError, setCheckError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const navigate = useNavigate();

  // Check if patient has filled their details
  useEffect(() => {
    const checkPatientData = async () => {
      const session = getSession();

      if (!session) {
        navigate("/login");
        return;
      }

      try {
        const response = await api.get(`/patientquery/user/${session.userId}`);

        // No record yet means the patient still has to fill in the form
        setShowPatientDataModal(!response.data?.data);
      } catch (error) {
        console.error("Error checking patient data:", error.response?.status, error.response?.data);

        setCheckError(getErrorMessage(error, "We couldn't verify your details. Please try again."));
      } finally {
        setCheckingData(false);
      }
    };

    checkPatientData();
  }, [navigate]);

  // Release the microphone if the patient leaves the page in the middle of a recording
  useEffect(() => {
    return () => {
      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;
        recorder.stop();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  // Timer effect
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setTimer((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
      setTimer(0);
    }
    return () => clearInterval(timerRef.current);
  }, [isRecording]);

  const handleStartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm') 
        ? 'audio/webm' 
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : 'audio/ogg';
      
      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        stream.getTracks().forEach(track => track.stop());
        await transcribeAudio(audioBlob);
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (error) {
      console.error("Error starting recording:", error);
      alert("Unable to access microphone. Please check permissions.");
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const transcribeAudio = async (audioBlob) => {
    if (audioBlob.size === 0) {
      alert("No audio was captured. Please try recording again.");
      return;
    }

    try {
      setProcessing(true);

      // Create audio URL for playback
      const audioUrl = URL.createObjectURL(audioBlob);
      setAudioPlayback(audioUrl);
      
      // Save the audio immediately
      setAnswers((prev) => {
        const updated = [...prev];
        updated[currentQuestionIndex] = { 
          audioBlob, 
          transcription: "Processing..." 
        };
        return updated;
      });

      // Try transcription via backend
      try {
        const formData = new FormData();
        
        // Get file extension from blob type
        const extension = audioBlob.type.split('/')[1] || 'webm';
        const audioFile = new File([audioBlob], `recording.${extension}`, { 
          type: audioBlob.type 
        });
        
        formData.append('audio', audioFile);
        formData.append('language_code', 'hi-IN');
        
        console.log("Sending audio to backend for transcription...", {
          audioSize: audioBlob.size,
          audioType: audioBlob.type
        });
        
        const response = await api.post('/transcribe', formData, { timeout: 30000 });

        const transcription = response.data.transcript || "";
        console.log("Transcription successful:", transcription);
        
        setAnswers((prev) => {
          const updated = [...prev];
          updated[currentQuestionIndex] = { 
            audioBlob, 
            transcription 
          };
          return updated;
        });
        
      } catch (transcriptionError) {
        console.warn("Transcription failed, but audio is saved:", transcriptionError.response?.data || transcriptionError.message);
        
        // Save without transcription on error
        setAnswers((prev) => {
          const updated = [...prev];
          updated[currentQuestionIndex] = { 
            audioBlob, 
            transcription: "" 
          };
          return updated;
        });
      }

      // Auto-advance to next question after successful recording
      const answeredIndex = currentQuestionIndex;
      setTimeout(() => {
        if (answeredIndex < questions.length - 1) {
          // Only move on if the patient is still on the question they just answered
          setCurrentQuestionIndex((prev) => {
            if (prev !== answeredIndex) return prev;
            setAudioPlayback(null);
            return prev + 1;
          });
        }
      }, 1000); // Small delay to show completion

    } catch (error) {
      console.error("Error processing audio:", error);
      alert("Error processing audio. Please try recording again.");
    } finally {
      setProcessing(false);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setAudioPlayback(null);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((prev) => prev - 1);
      setAudioPlayback(null);
    }
  };

  const handleSubmitQuiz = async () => {
    const unanswered = answers.filter(a => !a.audioBlob).length;
    if (unanswered > 0) {
      if (!window.confirm(`You have ${unanswered} unanswered questions. Do you want to submit anyway?`)) {
        return;
      }
    }

    const formData = new FormData();

    answers.forEach((answer, index) => {
      if (answer.audioBlob) {
        const extension = answer.audioBlob.type.split('/')[1] || 'webm';
        const audioFile = new File([answer.audioBlob], `question_${index + 1}.${extension}`, { 
          type: answer.audioBlob.type 
        });
        formData.append(`audioFile_question_${index + 1}`, audioFile);
        formData.append(`answer_question_${index + 1}`, answer.transcription || "");
      }
    });

    setSubmitting(true);
    setSubmitError("");

    try {
      // Transcribing every answer on the server can take a while
      await api.post("/submit", formData, { timeout: 600000 });

      navigate("/dashboard", { state: { notice: "Quiz successfully submitted! A doctor will review your responses." } });
    } catch (error) {
      console.error("Error submitting quiz", error.response?.data || error.message);
      setSubmitError(getErrorMessage(error, "There was an error submitting the quiz. Please try again."));
      setSubmitting(false);
    }
  };

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs < 10 ? `0${secs}` : secs}`;
  };

  const isQuestionAnswered = answers[currentQuestionIndex]?.audioBlob !== null;

  // Modal for missing patient data
  if (showPatientDataModal) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
          <div className="text-center">
            <AlertCircle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              Personal Details Required
            </h2>
            <p className="text-gray-600 mb-6">
              Before starting the quiz, you need to fill in your personal details. This helps us provide better care and keep accurate records.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  console.log("Navigating to /patient-form");
                  navigate("/patient-form");
                }}
                className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-md"
              >
                Fill Details
              </button>
              <button
                onClick={() => navigate("/dashboard")}
                className="flex-1 bg-gray-200 text-gray-700 px-6 py-3 rounded-lg font-semibold hover:bg-gray-300 transition-all"
              >
                Go Back
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (checkError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Something went wrong</h2>
          <p className="text-gray-600 mb-6">{checkError}</p>
          <div className="flex gap-3">
            <button
              onClick={() => window.location.reload()}
              className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-md"
            >
              Try Again
            </button>
            <button
              onClick={() => navigate("/dashboard")}
              className="flex-1 bg-gray-200 text-gray-700 px-6 py-3 rounded-lg font-semibold hover:bg-gray-300 transition-all"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (checkingData || submitting) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <p className="text-lg text-gray-600">
            {submitting ? "Submitting your quiz..." : "Verifying patient information..."}
          </p>
          {submitting && (
            <p className="text-sm text-gray-500 mt-2">This can take a minute. Please keep this page open.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Simple Progress Indicator - No Percentage */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-700">
              Question {currentQuestionIndex + 1} of {questions.length}
            </span>
            <button
              onClick={() => navigate("/dashboard")}
              disabled={isRecording}
              className="flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" />
              Back to dashboard
            </button>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2.5">
            <div 
              className="bg-gradient-to-r from-blue-600 to-indigo-600 h-2.5 rounded-full transition-all duration-300"
              style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {processing ? (
            <div className="p-12 text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
              <p className="text-xl text-gray-700 font-medium">
                Processing your response...
              </p>
              <p className="text-sm text-gray-500 mt-2">Please wait</p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-8 py-6">
                <div className="flex items-center justify-between">
                  <h1 className="text-3xl font-bold text-white">
                    Cognitive Assessment
                  </h1>
                  {isQuestionAnswered && (
                    <CheckCircle className="h-8 w-8 text-green-300" />
                  )}
                </div>
              </div>

              {/* Question Content */}
              <div className="p-8">
                <div className="mb-8">
                  <div className="text-xl leading-relaxed text-gray-800 space-y-4">
                    {questions[currentQuestionIndex].question.split("\n\n").map((text, idx) => (
                      <p key={idx} className={idx === 0 ? "font-semibold text-gray-900" : "text-gray-600"}>
                        {text}
                      </p>
                    ))}
                  </div>

                  {/* Images */}
                  {questions[currentQuestionIndex].images && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-6">
                      {questions[currentQuestionIndex].images.map((image, idx) => (
                        <div key={idx} className="relative group">
                          <img
                            src={`${process.env.PUBLIC_URL}/${image}`}
                            alt={`Question ${currentQuestionIndex + 1} object ${idx + 1}`}
                            className="w-full h-48 object-cover rounded-xl shadow-lg group-hover:shadow-xl transition-shadow"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recording Controls */}
                <div className="bg-gray-50 rounded-xl p-6 mb-6">
                  <div className="flex flex-col items-center space-y-4">
                    {isRecording ? (
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-2">
                          <div className="animate-pulse bg-red-500 rounded-full h-3 w-3"></div>
                          <Clock className="h-5 w-5 text-gray-600" />
                          <span className="text-lg font-mono font-bold text-gray-700">
                            {formatTime(timer)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-gray-600 text-sm">
                        {isQuestionAnswered ? "Response recorded. Record again to replace it." : "Click to record your answer"}
                      </p>
                    )}

                    <div className="flex flex-wrap justify-center gap-4">
                      <button
                        onClick={handleStartRecording}
                        disabled={isRecording}
                        className={`flex items-center gap-2 px-8 py-4 rounded-xl font-semibold transition-all transform ${
                          isRecording
                            ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                            : "bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700 hover:scale-105 shadow-lg"
                        }`}
                      >
                        <Mic className="h-5 w-5" />
                        Start Recording
                      </button>
                      <button
                        onClick={handleStopRecording}
                        disabled={!isRecording}
                        className={`flex items-center gap-2 px-8 py-4 rounded-xl font-semibold transition-all transform ${
                          !isRecording
                            ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                            : "bg-gradient-to-r from-red-500 to-red-600 text-white hover:from-red-600 hover:to-red-700 hover:scale-105 shadow-lg"
                        }`}
                      >
                        <MicOff className="h-5 w-5" />
                        Stop Recording
                      </button>
                    </div>

                    {/* Playback */}
                    {audioPlayback && (
                      <div className="w-full mt-4">
                        <audio 
                          controls 
                          src={audioPlayback}
                          className="w-full"
                        />
                      </div>
                    )}

                    {/* Transcription Display */}
                    {answers[currentQuestionIndex]?.transcription && answers[currentQuestionIndex]?.transcription !== "Processing..." && (
                      <div className="w-full bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
                        <p className="text-sm font-semibold text-blue-900 mb-1">Transcription:</p>
                        <p className="text-gray-700">{answers[currentQuestionIndex].transcription}</p>
                      </div>
                    )}
                  </div>
                </div>

                {submitError && (
                  <div role="alert" className="mb-6 flex items-center gap-2 text-red-700 bg-red-50 border border-red-200 px-4 py-3 rounded-lg">
                    <AlertCircle className="h-5 w-5 flex-shrink-0" />
                    <p className="text-sm font-medium">{submitError}</p>
                  </div>
                )}

                {/* Navigation (locked while recording so the answer stays with its question) */}
                <div className="flex justify-between items-center">
                  <button
                    onClick={handlePreviousQuestion}
                    disabled={currentQuestionIndex === 0 || isRecording}
                    className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${
                      currentQuestionIndex === 0 || isRecording
                        ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                        : "bg-gray-600 text-white hover:bg-gray-700 shadow-md hover:shadow-lg"
                    }`}
                  >
                    <ChevronLeft className="h-5 w-5" />
                    Previous
                  </button>

                  {currentQuestionIndex === questions.length - 1 ? (
                    <button
                      onClick={handleSubmitQuiz}
                      disabled={isRecording}
                      className="flex items-center gap-2 px-8 py-3 rounded-xl font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    >
                      <Send className="h-5 w-5" />
                      Submit Quiz
                    </button>
                  ) : (
                    <button
                      onClick={handleNextQuestion}
                      disabled={isRecording}
                      className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  )}
                </div>

                {/* Warning for unanswered */}
                {!isQuestionAnswered && (
                  <div className="mt-4 flex items-center gap-2 text-amber-600 bg-amber-50 px-4 py-3 rounded-lg">
                    <AlertCircle className="h-5 w-5" />
                    <p className="text-sm">This question hasn't been answered yet</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Answer Summary */}
        <div className="mt-6 bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Progress Summary</h3>
          <div className="grid grid-cols-5 md:grid-cols-8 gap-2">
            {answers.map((answer, idx) => (
              <div
                key={idx}
                className={`h-12 rounded-lg flex items-center justify-center font-semibold text-sm transition-all ${
                  answer.audioBlob
                    ? "bg-green-500 text-white"
                    : idx === currentQuestionIndex
                    ? "bg-blue-500 text-white ring-4 ring-blue-200"
                    : "bg-gray-200 text-gray-500"
                }`}
              >
                {idx + 1}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Quiz;