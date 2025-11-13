import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { 
  ArrowLeft, 
  Users, 
  Search, 
  Download, 
  X, 
  FileText,
  User,
  Calendar,
  Briefcase,
  MapPin,
  Phone,
  Activity,
  AlertCircle,
  Pill,
  ChevronDown,
  ChevronUp,
  Volume2,
  Globe,
  CheckCircle,
  Circle,
  Filter
} from "lucide-react";

const PatientQueriesPage = () => {
  const [patientQueries, setPatientQueries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedQuery, setSelectedQuery] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all"); // all, completed, pending
  const [showFilters, setShowFilters] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchPatientQueries = async () => {
      try {
        const token = localStorage.getItem("token");
        const queriesRes = await axios.get("https://alzheimeric-webapp.onrender.com//api/patientquery", {
          headers: { "x-auth-token": token },
        });
        console.log("Fetched patient queries:", queriesRes.data.data);
        setPatientQueries(queriesRes.data.data);
      } catch (err) {
        console.error(err.response?.data || err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchPatientQueries();
  }, []);

  const handleGoBack = () => {
    navigate("/dashboard");
  };

  const handleViewResponses = (query) => {
    console.log("Selected query:", query);
    setSelectedQuery(query);
  };

  const closeModal = () => {
    setSelectedQuery(null);
  };

  const handleToggleComplete = async (queryId, currentStatus) => {
    try {
      const token = localStorage.getItem("token");
      await axios.patch(
        `https://alzheimeric-webapp.onrender.com//api/patientquery/${queryId}/complete`,
        { isCompleted: !currentStatus },
        { headers: { "x-auth-token": token } }
      );
      
      // Update local state
      setPatientQueries(patientQueries.map(q => 
        q._id === queryId ? { ...q, isCompleted: !currentStatus } : q
      ));

      // Update selected query if it's open
      if (selectedQuery && selectedQuery._id === queryId) {
        setSelectedQuery({ ...selectedQuery, isCompleted: !currentStatus });
      }
    } catch (err) {
      console.error("Error updating completion status:", err);
      alert("Failed to update completion status");
    }
  };

  const handleDownloadResponses = () => {
    if (!selectedQuery) return;

    const responseText = selectedQuery.quizAnswers
      .map((answer) =>
        answer.answers
          .map((a, idx) => {
            const audioNote = a.audioFile ? `[Audio: ${a.audioFile}]` : '[No Audio]';
            const language = a.language ? ` (Detected: ${a.language})` : '';
            return `Question ${idx + 1}:\n${audioNote}\nEnglish Translation${language}: ${a.convertedText || 'No translation available'}\n`;
          })
          .join('\n')
      )
      .join('\n');

    const blob = new Blob([responseText], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${selectedQuery.name}_quiz_responses.txt`;
    link.click();
  };

  const filteredQueries = patientQueries.filter(query => {
    const matchesSearch = query.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      query.mobileNo?.includes(searchTerm) ||
      query.address?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || 
      (statusFilter === "completed" && query.isCompleted) ||
      (statusFilter === "pending" && !query.isCompleted);
    
    return matchesSearch && matchesStatus;
  });

  const completedCount = patientQueries.filter(q => q.isCompleted).length;
  const pendingCount = patientQueries.length - completedCount;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">Loading patient data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <div className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={handleGoBack}
                className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-200 shadow-md"
              >
                <ArrowLeft className="w-5 h-5" />
                <span className="font-medium">Back</span>
              </button>
              <div className="flex items-center space-x-3">
                <Users className="w-8 h-8 text-indigo-600" />
                <h1 className="text-2xl font-bold text-gray-900">Patient Records</h1>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2 bg-green-100 px-4 py-2 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="font-semibold text-green-900">{completedCount} Completed</span>
              </div>
              <div className="flex items-center space-x-2 bg-orange-100 px-4 py-2 rounded-lg">
                <Circle className="w-5 h-5 text-orange-600" />
                <span className="font-semibold text-orange-900">{pendingCount} Pending</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search Bar and Filters */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, mobile number, or address..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center space-x-2 px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
            >
              <Filter className="w-5 h-5" />
              <span>Filters</span>
              {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {/* Filter Options */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex flex-wrap gap-3">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-semibold text-gray-700">Status:</span>
                  <button
                    onClick={() => setStatusFilter("all")}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      statusFilter === "all"
                        ? "bg-indigo-600 text-white"
                        : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                    }`}
                  >
                    All ({patientQueries.length})
                  </button>
                  <button
                    onClick={() => setStatusFilter("completed")}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      statusFilter === "completed"
                        ? "bg-green-600 text-white"
                        : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                    }`}
                  >
                    Completed ({completedCount})
                  </button>
                  <button
                    onClick={() => setStatusFilter("pending")}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      statusFilter === "pending"
                        ? "bg-orange-600 text-white"
                        : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                    }`}
                  >
                    Pending ({pendingCount})
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Patients Table */}
        {filteredQueries.length === 0 ? (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-xl text-gray-600">No patient records found</p>
            <p className="text-gray-400 mt-2">Try adjusting your search criteria or filters</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gradient-to-r from-indigo-600 to-purple-600">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Patient Info</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Contact</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Medical History</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredQueries.map((query, index) => (
                    <PatientRow 
                      key={query._id} 
                      query={query} 
                      index={index}
                      onViewResponses={handleViewResponses}
                      onToggleComplete={handleToggleComplete}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal for Quiz Responses with Audio - Enhanced Version */}
      {selectedQuery && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-5 rounded-t-2xl flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <FileText className="w-6 h-6 text-white" />
                <h2 className="text-xl font-bold text-white">
                  Quiz Responses - {selectedQuery.name}
                </h2>
                {selectedQuery.isCompleted && (
                  <span className="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center space-x-1">
                    <CheckCircle className="w-4 h-4" />
                    <span>Completed</span>
                  </span>
                )}
              </div>
              <button
                onClick={closeModal}
                className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {selectedQuery.quizAnswers && selectedQuery.quizAnswers.length > 0 ? (
                selectedQuery.quizAnswers.map((answer, answerIndex) => (
                  <div key={answerIndex} className="space-y-4">
                    {answer.answers && answer.answers.map((a, idx) => {
                      // Get the question from the questions array
                      const questions = [
                        { question: "Is it morning or afternoon or evening?\n\nஇது காலை, மதியம் அல்லது மாலைதானா?" },
                        { question: "What day of the week is today?\n\nஇன்று வாரத்தின் எந்த நாளாகும்?" },
                        { question: "What date is it today?\n\nஇன்று என்ன தேதி?" },
                        { question: "Which month is today?\n\nஇன்றைய மாதம் எது?" },
                        { question: "What season of the year is this?\n\nஇது ஆண்டின் எந்த பருவமாகும்?" },
                        { question: "Under which post office does your village come?\n\nஉங்கள் கிராமம் எந்த தபாலகத்தில் உள்ளது?" },
                        { question: "Which district does your village fall under?\n\nஉங்கள் கிராமம் எந்த மாவட்டத்தில் உள்ளது?" },
                        { question: "Which village are you from?\n\nநீங்கள் எந்த கிராமத்தைச் சேர்ந்தவர்?" },
                        { question: "Which block (if the village has only blocks) OR which numbered area is this?\n\nஎந்த தொகுதி (கிராமத்தில் தொகுதிகள் மட்டுமே இருந்தால்) அல்லது எந்த எண் பகுதி இது?" },
                        { question: "Which place is this?\n\nஇது எந்த இடம்?" },
                        { question: "I went to Delhi and brought three things - pot, car, and coin. Can you tell me what are the three things I brought from Delhi?\n\nநான் டெல்லி சென்றேன், மூன்று பொருட்களை கொண்டுவந்தேன் - மண் பானை, கார், நாணயம். டெல்லியில் இருந்து நான் எதை எடுத்து வந்தேன் என்று கூற முடியுமா?", images: ["pot.png", "car.png", "coin.jpg"] },
                        { question: "Now can you tell me the names of the days of the week starting from Sunday?\n\nஇப்போது ஞாயிற்றுக்கிழமை முதல் வாரத்தின் நாட்களின் பெயர்களை கூற முடியுமா?" },
                        { question: "Now can you tell me the names of the days backward?\n\nஇப்போது வாரத்தின் நாட்களின் பெயர்களை பின்னோக்கி கூற முடியுமா?" },
                        { question: "What are the names of the three things which I told you that I brought from Delhi?\n\nடெல்லியில் இருந்து நான் எதை எடுத்து வந்தேன் என்று கூறிய மூன்று பொருட்களின் பெயர்கள் என்ன?" },
                        { question: "Can you tell me these objects?\n\nஇந்த பொருட்களை நீங்கள் சொல்ல முடியுமா?", images: ["watch.jpg", "pen.jpg"] },
                        { question: "Now I am going to say something, listen carefully and repeat it exactly as I say: 'Neither this nor that.'\n\nநான் இப்போது ஒரு செய்தியைச் சொல்லப் போகிறேன், கவனமாக கேளுங்கள், நான் சொல்வதைக் கேட்டு அதேபடி துல்லியமாக கூறுங்கள்: 'இது அல்ல, அது அல்ல.'" }
                      ];
                      
                      const currentQuestion = questions[idx];
                      
                      return (
                        <div key={a._id || idx} className="bg-white rounded-xl border-2 border-gray-200 overflow-hidden shadow-md">
                          {/* Question Header */}
                          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                                  <span className="text-indigo-600 font-bold text-sm">{idx + 1}</span>
                                </div>
                                <h3 className="font-bold text-white text-lg">Question {idx + 1}</h3>
                              </div>
                              <div className="flex items-center space-x-2">
                                {a.language && a.language !== 'unknown' && (
                                  <div className="flex items-center space-x-1 bg-white bg-opacity-20 px-2 py-1 rounded text-xs">
                                    <Globe className="w-3 h-3 text-white" />
                                    <span className="text-white font-medium">{a.language}</span>
                                  </div>
                                )}
                                {a.audioFile && (
                                  <Volume2 className="w-5 h-5 text-white" />
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="p-5 space-y-4">
                            {/* Question Display */}
                            {currentQuestion && (
                              <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4">
                                <div className="flex items-start space-x-2 mb-2">
                                  <FileText className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                                  <div className="flex-1">
                                    <p className="text-sm font-semibold text-blue-900 mb-2">Question:</p>
                                    <div className="space-y-2">
                                      {currentQuestion.question.split("\n\n").map((text, textIdx) => (
                                        <p key={textIdx} className={textIdx === 0 ? "text-gray-900 font-medium" : "text-gray-700"}>
                                          {text}
                                        </p>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                                
                                {/* Images if present */}
                                {currentQuestion.images && (
                                  <div className="grid grid-cols-3 gap-2 mt-3">
                                    {currentQuestion.images.map((image, imgIdx) => (
                                      <div key={imgIdx} className="relative">
                                        <img
                                          src={`/${image}`}
                                          alt={`Question ${idx + 1} Image ${imgIdx + 1}`}
                                          className="w-full h-24 object-cover rounded-lg border border-gray-200"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Patient's Answer Section */}
                            <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-4">
                              <div className="flex items-center space-x-2 mb-3">
                                <User className="w-5 h-5 text-green-600" />
                                <p className="text-sm font-semibold text-green-900">Patient's Answer:</p>
                              </div>

                              {/* Audio Player */}
                              {a.audioFile && (
                                <div className="mb-3 bg-white rounded-lg p-3 border border-green-200">
                                  <audio 
                                    controls 
                                    className="w-full"
                                    src={`https://alzheimeric-webapp.onrender.com//api/submit/audio/${a.audioFile}`}
                                  >
                                    Your browser does not support the audio element.
                                  </audio>
                                </div>
                              )}

                              {/* English Translation */}
                              <div>
                                <div className="flex items-center space-x-2 mb-2">
                                  <p className="text-sm font-semibold text-gray-700">English Translation:</p>
                                  {a.language && a.language !== 'unknown' && a.language !== 'en-IN' && (
                                    <span className="text-xs bg-green-200 text-green-800 px-2 py-0.5 rounded font-medium">
                                      Auto-translated from {a.language}
                                    </span>
                                  )}
                                </div>
                                {a.convertedText ? (
                                  <div className="bg-white border border-green-200 rounded-lg p-3">
                                    <p className="text-gray-800 leading-relaxed">{a.convertedText}</p>
                                  </div>
                                ) : (
                                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 flex items-center space-x-2">
                                    <AlertCircle className="w-4 h-4 text-yellow-600 flex-shrink-0" />
                                    <p className="text-yellow-700 italic text-sm">No translation available</p>
                                  </div>
                                )}
                                
                                {a.processingError && (
                                  <div className="mt-2 flex items-center space-x-2 text-amber-600 text-sm bg-amber-50 p-2 rounded border border-amber-200">
                                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                                    <span>Processing error: {a.processingError}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <AlertCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600">No quiz responses available</p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="border-t border-gray-200 px-6 py-4 bg-gray-50 rounded-b-2xl flex justify-between">
              <div className="flex space-x-3">
                <button
                  onClick={handleDownloadResponses}
                  className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium shadow-md"
                >
                  <Download className="w-5 h-5" />
                  <span>Download Report</span>
                </button>
                <button
                  onClick={() => handleToggleComplete(selectedQuery._id, selectedQuery.isCompleted)}
                  className={`flex items-center space-x-2 px-6 py-3 rounded-lg transition-colors font-medium shadow-md ${
                    selectedQuery.isCompleted
                      ? "bg-orange-600 text-white hover:bg-orange-700"
                      : "bg-indigo-600 text-white hover:bg-indigo-700"
                  }`}
                >
                  {selectedQuery.isCompleted ? (
                    <>
                      <Circle className="w-5 h-5" />
                      <span>Mark as Pending</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      <span>Mark as Completed</span>
                    </>
                  )}
                </button>
              </div>
              <button
                onClick={closeModal}
                className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const PatientRow = ({ query, index, onViewResponses, onToggleComplete }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <tr className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-indigo-50 transition-colors`}>
        {/* Status Column */}
        <td className="px-6 py-4">
          <button
            onClick={() => onToggleComplete(query._id, query.isCompleted)}
            className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors font-medium text-sm ${
              query.isCompleted
                ? "bg-green-100 text-green-800 hover:bg-green-200"
                : "bg-orange-100 text-orange-800 hover:bg-orange-200"
            }`}
          >
            {query.isCompleted ? (
              <>
                <CheckCircle className="w-5 h-5" />
                <span>Completed</span>
              </>
            ) : (
              <>
                <Circle className="w-5 h-5" />
                <span>Pending</span>
              </>
            )}
          </button>
        </td>

        {/* Patient Info */}
        <td className="px-6 py-4">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <User className="w-4 h-4 text-indigo-600" />
              <span className="font-semibold text-gray-900">{query.name}</span>
            </div>
            <div className="flex items-center space-x-4 text-sm text-gray-600">
              <span className="flex items-center space-x-1">
                <span className="font-medium">Gender:</span>
                <span>{query.gender}</span>
              </span>
              <span className="flex items-center space-x-1">
                <Calendar className="w-3 h-3" />
                <span>{query.age} yrs</span>
              </span>
            </div>
            {query.dateOfBirth && (
              <div className="text-sm text-gray-500">
                DOB: {new Date(query.dateOfBirth).toLocaleDateString()}
              </div>
            )}
            {query.occupation && (
              <div className="flex items-center space-x-1 text-sm text-gray-600">
                <Briefcase className="w-3 h-3" />
                <span>{query.occupation}</span>
              </div>
            )}
          </div>
        </td>

        {/* Contact */}
        <td className="px-6 py-4">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-sm">
              <Phone className="w-4 h-4 text-green-600" />
              <span className="text-gray-900">{query.mobileNo}</span>
            </div>
            <div className="flex items-start space-x-2 text-sm text-gray-600">
              <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-600" />
              <span className="line-clamp-2">{query.address}</span>
            </div>
          </div>
        </td>

        {/* Medical History */}
        <td className="px-6 py-4">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-medium">
                Surgery: <span className={query.previousSurgery === 'Yes' ? 'text-orange-600' : 'text-green-600'}>
                  {query.previousSurgery || 'N/A'}
                </span>
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <Pill className="w-4 h-4 text-purple-600" />
              <span className="text-sm font-medium">
                Prescription: <span className={query.medicalPrescription === 'Yes' ? 'text-orange-600' : 'text-green-600'}>
                  {query.medicalPrescription || 'N/A'}
                </span>
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <span className="text-sm font-medium">
                Chronic: <span className={query.chronicDisease === 'Yes' ? 'text-red-600' : 'text-green-600'}>
                  {query.chronicDisease || 'N/A'}
                </span>
              </span>
            </div>
            {(query.previousSurgery === 'Yes' || query.medicalPrescription === 'Yes' || query.chronicDisease === 'Yes') && (
              <button
                onClick={() => setExpanded(!expanded)}
                className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center space-x-1 mt-2"
              >
                {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                <span>{expanded ? 'Hide' : 'Show'} Details</span>
              </button>
            )}
          </div>
        </td>

        {/* Actions */}
        <td className="px-6 py-4">
          <button
            onClick={() => onViewResponses(query)}
            className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium shadow-sm"
          >
            <FileText className="w-4 h-4" />
            <span>View Quiz</span>
          </button>
        </td>
      </tr>

      {/* Expanded Details Row */}
      {expanded && (
        <tr className={index % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
          <td colSpan="5" className="px-6 py-4">
            <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
              {query.previousSurgeryDetails && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1 flex items-center space-x-2">
                    <Activity className="w-4 h-4 text-blue-600" />
                    <span>Previous Surgery Details:</span>
                  </h4>
                  <p className="text-sm text-gray-700 ml-6">{query.previousSurgeryDetails}</p>
                </div>
              )}
              {query.medicalPrescriptionDetails && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1 flex items-center space-x-2">
                    <Pill className="w-4 h-4 text-purple-600" />
                    <span>Medical Prescription Details:</span>
                  </h4>
                  <p className="text-sm text-gray-700 ml-6">{query.medicalPrescriptionDetails}</p>
                </div>
              )}
              {query.chronicDiseaseDetails && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1 flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-red-600" />
                    <span>Chronic Disease Details:</span>
                  </h4>
                  <p className="text-sm text-gray-700 ml-6">{query.chronicDiseaseDetails}</p>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

export default PatientQueriesPage;