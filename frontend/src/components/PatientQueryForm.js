import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { User, Calendar, Briefcase, MapPin, Phone, Stethoscope, FileText, Activity, AlertCircle } from "lucide-react";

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
    chronicDiseaseDetails: "",
    user: ""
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
    chronicDiseaseDetails,
    user
  } = formData;

  const [showPreviousSurgeryDetails, setShowPreviousSurgeryDetails] = useState(false);
  const [showMedicalPrescriptionDetails, setShowMedicalPrescriptionDetails] = useState(false);
  const [showChronicDiseaseDetails, setShowChronicDiseaseDetails] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    const storedUserId = localStorage.getItem("userId");
    if (storedUserId) {
      setFormData((prevData) => ({ ...prevData, user: storedUserId }));
    }
  }, []);

  const onChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const onDropdownChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });

    if (name === "previousSurgery") {
      setShowPreviousSurgeryDetails(value === "yes");
    } else if (name === "medicalPrescription") {
      setShowMedicalPrescriptionDetails(value === "yes");
    } else if (name === "chronicDisease") {
      setShowChronicDiseaseDetails(value === "yes");
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post("https://alzheimeric-webapp.onrender.com//api/patientquery", formData);
      alert("Patient query submitted successfully");
      navigate("/dashboard");
    } catch (err) {
      console.error(err.response.data);
      alert("Failed to submit the patient query. Please try again.");
    }
  };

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-6">
            <div className="flex items-center space-x-3">
              <div className="bg-white rounded-full p-2">
                <Stethoscope className="h-8 w-8 text-blue-600" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-white">Patient Query Form</h2>
                <p className="text-blue-100 mt-1">Please fill in your medical information</p>
              </div>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={onSubmit} className="px-8 py-8">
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
                  type="text"
                  value={mobileNo}
                  onChange={onChange}
                  placeholder="Enter your mobile number"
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
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-4 px-6 rounded-lg font-semibold text-lg shadow-lg hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-300 transform transition duration-150 ease-in-out hover:scale-[1.02] active:scale-[0.98]"
              >
                Submit Patient Information
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PatientQueryForm;