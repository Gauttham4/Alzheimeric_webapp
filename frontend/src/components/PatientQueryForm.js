import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { User, Calendar, Briefcase, MapPin, Phone, Stethoscope, FileText, Activity, AlertCircle, ArrowLeft } from "lucide-react";
import api, { getErrorMessage } from "../api";
import { getSession } from "../session";

// These live outside the form component on purpose: defining them inside would
// recreate them on every keystroke and the inputs would lose focus while typing.
const InputField = ({ icon: Icon, label, ...props }) => (
  <div>
    <label htmlFor={props.id} className="block text-sm font-semibold text-gray-700 mb-2">
      {label}
    </label>
    <div className="relative">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <Icon className="h-5 w-5 text-gray-400" />
      </div>
      <input
        {...props}
        className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-150 ease-in-out"
      />
    </div>
  </div>
);

const SelectField = ({ icon: Icon, label, children, ...props }) => (
  <div>
    <label htmlFor={props.id} className="block text-sm font-semibold text-gray-700 mb-2">
      {label}
    </label>
    <div className="relative">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <Icon className="h-5 w-5 text-gray-400" />
      </div>
      <select
        {...props}
        className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-150 ease-in-out appearance-none bg-white"
      >
        {children}
      </select>
      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
        <svg className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
      </div>
    </div>
  </div>
);

const PatientQueryForm = () => {
  const [formData, setFormData] = useState({
    name: "",
    gender: "",
    age: "",
    dateOfBirth: "",
    occupation: "",
    address: "",
    mobileNo: "",
    previousSurgery: "",
    medicalPrescription: "",
    chronicDisease: "",
    previousSurgeryDetails: "",
    medicalPrescriptionDetails: "",
    chronicDiseaseDetails: ""
  });

  const {
    name,
    gender,
    age,
    dateOfBirth,
    occupation,
    address,
    mobileNo,
    previousSurgery,
    medicalPrescription,
    chronicDisease,
    previousSurgeryDetails,
    medicalPrescriptionDetails,
    chronicDiseaseDetails
  } = formData;

  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdate, setIsUpdate] = useState(false);
  const [error, setError] = useState("");

  const showPreviousSurgeryDetails = previousSurgery === "yes";
  const showMedicalPrescriptionDetails = medicalPrescription === "yes";
  const showChronicDiseaseDetails = chronicDisease === "yes";

  const navigate = useNavigate();

  // Load details the patient has already submitted so they can review and update them
  useEffect(() => {
    const loadExisting = async () => {
      const session = getSession();
      if (!session) {
        setLoading(false);
        return;
      }

      try {
        const res = await api.get(`/patientquery/user/${session.userId}`);
        const saved = res.data.data;
        if (saved) {
          setIsUpdate(true);
          setFormData((prevData) => {
            const next = { ...prevData };
            Object.keys(prevData).forEach((key) => {
              if (saved[key] !== undefined && saved[key] !== null) {
                next[key] = key === "dateOfBirth" ? String(saved[key]).slice(0, 10) : String(saved[key]);
              }
            });
            return next;
          });
        }
      } catch (err) {
        // The form still works without the saved details, so just start from a blank one
        console.error(err.response?.data || err.message);
      } finally {
        setLoading(false);
      }
    };

    loadExisting();
  }, []);

  const onChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const onDropdownChange = onChange;

  const onSubmit = async (e) => {
    e.preventDefault();

    if (!/^[0-9]{10}$/.test(mobileNo.trim())) {
      setError("Mobile number must be exactly 10 digits.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      await api.post("/patientquery", {
        ...formData,
        mobileNo: mobileNo.trim(),
        // Details only apply when the matching question is answered "yes"
        previousSurgeryDetails: showPreviousSurgeryDetails ? previousSurgeryDetails : "",
        medicalPrescriptionDetails: showMedicalPrescriptionDetails ? medicalPrescriptionDetails : "",
        chronicDiseaseDetails: showChronicDiseaseDetails ? chronicDiseaseDetails : ""
      });
      navigate("/dashboard", { state: { notice: "Your details have been saved. You can now take the quiz." } });
    } catch (err) {
      console.error(err.response?.data || err.message);
      setError(getErrorMessage(err, "Failed to submit your details. Please try again."));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <p className="text-lg text-gray-600">Loading your details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </button>
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-6">
            <div className="flex items-center space-x-3">
              <div className="bg-white rounded-full p-2">
                <Stethoscope className="h-8 w-8 text-blue-600" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-white">Patient Query Form</h2>
                <p className="text-blue-100 mt-1">
                  {isUpdate ? "Review and update your medical information" : "Please fill in your medical information"}
                </p>
              </div>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={onSubmit} className="px-8 py-8">
            {error && (
              <div role="alert" className="mb-6 flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-4">
                <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm font-medium text-red-800">{error}</p>
              </div>
            )}

            {/* Personal Information Section */}
            <div className="mb-8">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                <User className="h-5 w-5 mr-2 text-blue-600" />
                Personal Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InputField
                  icon={User}
                  label="Full Name"
                  id="name"
                  name="name"
                  type="text"
                  value={name}
                  onChange={onChange}
                  placeholder="Enter your full name"
                  required
                />
                
                <SelectField
                  icon={User}
                  label="Gender"
                  id="gender"
                  name="gender"
                  value={gender}
                  onChange={onChange}
                  required
                >
                  <option value="">Select Gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </SelectField>

                <InputField
                  icon={Calendar}
                  label="Age"
                  id="age"
                  name="age"
                  type="number"
                  min="0"
                  max="150"
                  value={age}
                  onChange={onChange}
                  placeholder="Enter your age"
                  required
                />

                <InputField
                  icon={Calendar}
                  label="Date of Birth"
                  id="dateOfBirth"
                  name="dateOfBirth"
                  type="date"
                  value={dateOfBirth}
                  onChange={onChange}
                  required
                />

                <InputField
                  icon={Briefcase}
                  label="Occupation"
                  id="occupation"
                  name="occupation"
                  type="text"
                  value={occupation}
                  onChange={onChange}
                  placeholder="Enter your occupation"
                  required
                />

                <InputField
                  icon={Phone}
                  label="Mobile Number"
                  id="mobileNo"
                  name="mobileNo"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={mobileNo}
                  onChange={onChange}
                  placeholder="10-digit mobile number"
                  required
                />
              </div>

              <div className="mt-6">
                <label htmlFor="address" className="block text-sm font-semibold text-gray-700 mb-2">
                  Address
                </label>
                <div className="relative">
                  <div className="absolute top-3 left-3 pointer-events-none">
                    <MapPin className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="address"
                    name="address"
                    type="text"
                    value={address}
                    onChange={onChange}
                    placeholder="Enter your complete address"
                    required
                    className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-150 ease-in-out"
                  />
                </div>
              </div>
            </div>

            {/* Medical History Section */}
            <div className="mb-8">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                <Activity className="h-5 w-5 mr-2 text-blue-600" />
                Medical History
              </h3>
              <div className="space-y-6">
                <div>
                  <SelectField
                    icon={Stethoscope}
                    label="Previous Surgery"
                    id="previousSurgery"
                    name="previousSurgery"
                    value={previousSurgery}
                    onChange={onDropdownChange}
                    required
                  >
                    <option value="">Select Option</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </SelectField>
                  {showPreviousSurgeryDetails && (
                    <div className="mt-4 animate-fadeIn">
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                          <AlertCircle className="h-4 w-4 mr-2 text-blue-600" />
                          Surgery Details
                        </label>
                        <textarea
                          id="previousSurgeryDetails"
                          name="previousSurgeryDetails"
                          value={previousSurgeryDetails}
                          onChange={onChange}
                          placeholder="Please provide details about previous surgery"
                          rows="3"
                          className="block w-full px-3 py-2 border border-blue-300 rounded-lg shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <SelectField
                    icon={FileText}
                    label="Current Medical Prescription"
                    id="medicalPrescription"
                    name="medicalPrescription"
                    value={medicalPrescription}
                    onChange={onDropdownChange}
                    required
                  >
                    <option value="">Select Option</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </SelectField>
                  {showMedicalPrescriptionDetails && (
                    <div className="mt-4 animate-fadeIn">
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                          <AlertCircle className="h-4 w-4 mr-2 text-blue-600" />
                          Prescription Details
                        </label>
                        <textarea
                          id="medicalPrescriptionDetails"
                          name="medicalPrescriptionDetails"
                          value={medicalPrescriptionDetails}
                          onChange={onChange}
                          placeholder="Please provide details about your current medications"
                          rows="3"
                          className="block w-full px-3 py-2 border border-blue-300 rounded-lg shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <SelectField
                    icon={Activity}
                    label="Any Chronic Disease"
                    id="chronicDisease"
                    name="chronicDisease"
                    value={chronicDisease}
                    onChange={onDropdownChange}
                    required
                  >
                    <option value="">Select Option</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </SelectField>
                  {showChronicDiseaseDetails && (
                    <div className="mt-4 animate-fadeIn">
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                          <AlertCircle className="h-4 w-4 mr-2 text-blue-600" />
                          Disease Details
                        </label>
                        <textarea
                          id="chronicDiseaseDetails"
                          name="chronicDiseaseDetails"
                          value={chronicDiseaseDetails}
                          onChange={onChange}
                          placeholder="Please provide details about any chronic conditions"
                          rows="3"
                          className="block w-full px-3 py-2 border border-blue-300 rounded-lg shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="mt-8">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-4 px-6 rounded-lg font-semibold text-lg shadow-lg hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-300 transform transition duration-150 ease-in-out hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none"
              >
                {isSubmitting
                  ? "Saving..."
                  : isUpdate
                  ? "Update Patient Information"
                  : "Submit Patient Information"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PatientQueryForm;