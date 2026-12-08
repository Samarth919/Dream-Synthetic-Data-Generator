"use client";
import { motion } from "framer-motion";
import { useState } from "react";
import axios from "axios";

const DreamBackground = () => (
  <div className="absolute inset-0 overflow-hidden">
    <div className="absolute left-16 top-12 hidden lg:block">
      <motion.span 
        className="text-7xl font-extralight tracking-wider text-white opacity-90"
        style={{ fontFamily: 'Inter, system-ui, sans-serif', letterSpacing: '0.1em' }}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: "easeOut" }}
      >
        D.R.E.A.M.
      </motion.span>
    </div>
    <svg 
       viewBox="0 0 800 600" 
       className="absolute right-0 h-full w-2/3"
       preserveAspectRatio="none"
     >
       <motion.path
         initial={{ opacity: 0, pathLength: 0 }}
         animate={{ opacity: 1, pathLength: 1 }}
         transition={{ duration: 2, ease: "easeInOut" }}
         d="M300,0 L800,0 L800,600 L400,600 Q350,300 300,0"
         fill="#0066ff"
         opacity="0.8"
       />
   </svg>
   </div>
 );

  
const FeatureInput = ({ feature, index, updateFeature, removeFeature, showDistribution = false }) => (
  <div className="space-y-4 p-4 bg-gray-800/50 rounded-lg mb-4">
    <input
      type="text"
      placeholder="Feature name"
      value={feature.name}
      onChange={(e) => updateFeature(index, "name", e.target.value)}
      className="w-full p-2 rounded bg-gray-700/50 text-white border border-gray-600 focus:outline-none focus:border-blue-500"
    />
    <select 
      value={feature.datatype} 
      onChange={(e) => updateFeature(index, "datatype", e.target.value)}
      className="w-full p-2 rounded bg-gray-700/50 text-white border border-gray-600 focus:outline-none focus:border-blue-500"
    >
      <option value="">Select data type</option>
      <option value="float">Float</option>
      <option value="integer">Integer</option>
      <option value="string">String</option>
    </select>
    <input
      type="text"
      placeholder={"Range (e.g., 1-100) / Mean"}
      value={feature.range_or_mean}
      onChange={(e) => updateFeature(index, "range_or_mean", e.target.value)}
      className="w-full p-2 rounded bg-gray-700/50 text-white border border-gray-600 focus:outline-none focus:border-blue-500"
    />
    {feature.datatype && (
      <input
        type="text"
        placeholder="Standard deviation"
        value={feature.std_dev}
        onChange={(e) => updateFeature(index, "std_dev", e.target.value)}
        className="w-full p-2 rounded bg-gray-700/50 text-white border border-gray-600 focus:outline-none focus:border-blue-500"
      />
    )}
    {showDistribution && feature.datatype !== "string" && (
      <div>
        <label className="block text-sm text-gray-400 mb-1">Distribution for this feature</label>
        <select
          value={feature.distribution || ""}
          onChange={(e) => updateFeature(index, "distribution", e.target.value)}
          className="w-full p-2 rounded bg-gray-700/50 text-white border border-gray-600 focus:outline-none focus:border-blue-500"
        >
          <option value="">Same as dataset default</option>
          <option value="gaussian">Gaussian (Normal)</option>
          <option value="uniform">Uniform</option>
          <option value="exponential">Exponential</option>
          <option value="linear">Linear</option>
        </select>
      </div>
    )}
    <button
      type="button"
      onClick={() => removeFeature(index)}
      className="text-red-400 hover:text-red-300"
    >
      Remove Feature
    </button>
  </div>
);

export default function Home() {
  const [formData, setFormData] = useState({
    model_description: "",
    data: {
      type: "labeled", // Default value since it's required
      output_format: "json", // Default value
      distribution: "Gaussian", // Default value
      linearity_ratio: "",
      num_samples: "",
      features: [], // Will be generated based on advanced UI
    },
    target: {
      type: "prediction", // Default value
      features: [],
    },
    // UI form fields
    typeOfData: "",
    numSamples: "",
    datasetType: "",
    distributionType: "",
    csvFile: null,
    classes: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [preview, setPreview] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Special handling for numbers
    if (name === "numSamples") {
      const parsedValue = value === "" ? "" : parseInt(value);
      setFormData({
        ...formData,
        [name]: parsedValue,
        data: { ...formData.data, num_samples: parsedValue }
      });
    } else if (name === "distributionType") {
      setFormData({ 
        ...formData, 
        [name]: value,
        data: { ...formData.data, distribution: value }
      });
    } else if (name === "datasetType") {
      setFormData({ 
        ...formData, 
        [name]: value,
        data: { ...formData.data, output_format: value.toLowerCase() }
      });
    } else if (name === "typeOfData") {
      setFormData({
        ...formData,
        [name]: value,
      });
    } else if (name === "classes") {
      setFormData({
        ...formData,
        classes: value,
      });
    } else if (name === "model_description") {
      setFormData({
        ...formData,
        model_description: value,
      });
    } else if (name === "linearity_ratio") {
      setFormData({
        ...formData,
        data: { ...formData.data, linearity_ratio: value }
      });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

const handleFileUpload = async (e) => {
  const file = e.target.files[0];
  if (file) {
    setFormData({
      ...formData,
      csvFile: file
    });

    try {
      // Create form data for file upload
      const formData = new FormData();
      formData.append('file', file);

      // Process CSV file
      const response = await axios.post('/api/process-csv', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Update features with processed data
      if (response.data.features) {
        setFormData(prevState => ({
          ...prevState,
          data: {
            ...prevState.data,
            features: response.data.features
          }
        }));

        // Show success message
        setSuccess(`Loaded ${response.data.features.length} numeric columns from your CSV`);
        setTimeout(() => setSuccess(""), 3000);
      }
    } catch (error) {
      console.error('Error processing CSV:', error);
      setError(error.response?.data?.error || 'Error processing CSV file');
    }
  }
};

  const updateFeature = (index, field, value, isTarget = false) => {
    if (isTarget) {
      const newFeatures = [...formData.target.features];
      newFeatures[index] = { ...newFeatures[index], [field]: value };
      setFormData({
        ...formData,
        target: { ...formData.target, features: newFeatures }
      });
    } else {
      const newFeatures = [...formData.data.features];
      newFeatures[index] = { ...newFeatures[index], [field]: value };
      setFormData({
        ...formData,
        data: { ...formData.data, features: newFeatures }
      });
    }
  };

  const removeFeature = (index, isTarget = false) => {
    if (isTarget) {
      const newFeatures = formData.target.features.filter((_, i) => i !== index);
      setFormData({
        ...formData,
        target: { ...formData.target, features: newFeatures }
      });
    } else {
      const newFeatures = formData.data.features.filter((_, i) => i !== index);
      setFormData({
        ...formData,
        data: { ...formData.data, features: newFeatures }
      });
    }
  };

  const addFeature = (isTarget = false) => {
    const newFeature = {
      name: "",
      datatype: formData.typeOfData ? formData.typeOfData.toLowerCase() : "",
      range_or_mean: "",
      std_dev: "",
      distribution: ""
    };

    if (isTarget) {
      setFormData({
        ...formData,
        target: {
          ...formData.target,
          features: [...formData.target.features, newFeature]
        }
      });
    } else {
      setFormData({
        ...formData,
        data: {
          ...formData.data,
          features: [...formData.data.features, newFeature]
        }
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");
    setPreview(null);
  
    try {
      // Validate required fields
      if (!formData.numSamples || isNaN(parseInt(formData.numSamples))) {
        throw new Error("Number of samples is required and must be a valid number");
      }
      
      if (!formData.data.features || formData.data.features.length === 0) {
        throw new Error("At least one feature is required");
      }
      
      
      if (!formData.distributionType) {
        throw new Error("Distribution type is required");
      }
      
      // Build MongoDB-compatible config structure
      const finalConfig = {
        model_description: formData.model_description || `${formData.typeOfData} dataset with ${formData.data.features.length} features`,
        data: {
          type: formData.data.type,
          output_format: formData.datasetType ? formData.datasetType.toLowerCase() : "json",
          distribution: formData.distributionType || "Gaussian",
          linearity_ratio: formData.data.linearity_ratio || "",
          num_samples: parseInt(formData.numSamples),
          features: formData.data.features,
        },
        target: {
          type: formData.target.type,
          features: formData.target.features,
        },
      };
  
      // Add classes if classification is selected
      if (formData.target.type === "classification" && formData.classes) {
        finalConfig.target.classes = formData.classes.split(",").map(c => c.trim());
      }
  
      // Add CSV data if a file was uploaded
      if (formData.csvFile) {
        const csvContent = await formData.csvFile.text();
        finalConfig.csvData = csvContent;
      }
  
      console.log("Submitting config:", finalConfig);
  
      // Send JSON data to internal API
      const response = await axios.post("/api/submit-config", finalConfig);
      console.log("Data saved successfully:✅", response.data.syntheticFile);
      let finalCSVData = response.data.syntheticFile;

      // Create a Blob (file) from the CSV data
      const isJson = response.data.format === "json";
      const blob = new Blob([finalCSVData], { type: isJson ? "application/json" : "text/csv" });
      const url = window.URL.createObjectURL(blob);

      // Create a temporary link element and trigger download
      const a = document.createElement("a");
      a.href = url;
      a.download = isJson ? "synthetic_data.json" : "synthetic_data.csv"; // File name
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setPreview({ columns: response.data.columns, rows: response.data.preview });
      setSuccess(`Generated ${response.data.rows} rows. Your download has started.`);
    } catch (err) {
      const errorMessage = err.response?.data?.error || err.message || "Failed to save data";
      setError(errorMessage);
      console.error("Error submitting form:", err);
    } finally {
      setLoading(false);
    }
  };
  

  return (
    <div className="relative min-h-screen bg-black text-white">
      <DreamBackground />
      <div className="relative w-full flex justify-center lg:justify-end pt-4 lg:pr-24">
        <motion.div
          className="relative w-full max-w-3xl p-8 bg-gray-900/50 backdrop-blur-sm rounded-2xl shadow-lg mx-6"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: "easeOut", delay: 0.5 }}
        >
          <h1 className="text-3xl font-bold text-center mb-6 text-gray-200">
            Synthetic Data Generator
          </h1>

          {error && (
            <div className="text-red-400 p-3 mb-4 bg-red-900/30 rounded">
              {error}
            </div>
          )}
          
          {success && (
            <div className="text-green-400 p-3 mb-4 bg-green-900/30 rounded">
              {success}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="bg-white text-black p-4 rounded-md mb-4">
            <p className="text-lg font-semibold">
             A Friendly Nudge for Better Data
            </p>
           <ul className="list-disc list-inside text-sm mt-2">
          <li>
            Make sure your standard deviation matches your range to maintain the right level of variation in your dataset. Too much or too little spread can impact data quality.
          </li>
          <li>
          Understand your linearity-to-nonlinearity ratio to control noise levels effectively. A higher non-linearity means more randomness, so adjust it based on your needs.
          </li>
          <li>
          Pick a distribution that fits your data’s nature—Gaussian for natural variations, exponential for skewed data, or uniform for evenly spread values.
          </li>
          </ul>
       </div>
            <motion.div whileHover={{ scale: 1.05 }} transition={{ duration: 0.2 }}>
            
            
            
              <label className="block text-gray-300">Model Description</label>
              <input
                type="text"
                name="model_description"
                value={formData.model_description}
                onChange={handleChange}
                className="w-full p-3 bg-gray-800/50 rounded-md border border-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter model description"
              />
            </motion.div>
            
            <motion.div whileHover={{ scale: 1.05 }} transition={{ duration: 0.2 }}>
              <label className="block text-gray-300">Upload CSV File (Optional)</label>
              <input
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="w-full p-3 bg-gray-800/50 rounded-md border border-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </motion.div>

            <motion.div whileHover={{ scale: 1.05 }} transition={{ duration: 0.2 }}>
              <label className="block text-gray-300">Dataset Type</label>
              <div className="space-x-4">
                <label className="inline-flex items-center">
                  <input
                    type="radio"
                    name="data.type"
                    value="labeled"
                    checked={formData.data.type === "labeled"}
                    onChange={(e) => setFormData({
                      ...formData,
                      data: { ...formData.data, type: e.target.value }
                    })}
                    className="mr-2"
                  />
                  <span>Labelled</span>
                </label>
                <label className="inline-flex items-center">
                  <input
                    type="radio"
                    name="data.type"
                    value="unlabeled"
                    checked={formData.data.type === "unlabeled"}
                    onChange={(e) => setFormData({
                      ...formData,
                      data: { ...formData.data, type: e.target.value }
                    })}
                    className="mr-2"
                  />
                  <span>Unlabelled</span>
                </label>
              </div>
            </motion.div>

            {formData.data.type === "labeled" && (
              <motion.div whileHover={{ scale: 1.05 }} transition={{ duration: 0.2 }}>
                <label className="block text-gray-300">Target Type</label>
                <select 
                  value={formData.target.type}
                  onChange={(e) => setFormData({
                    ...formData,
                    target: { 
                      type: e.target.value,
                      features: e.target.value === "prediction" ? formData.target.features : []
                    }
                  })}
                  className="w-full p-3 bg-gray-800/50 rounded-md border border-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="prediction">Prediction</option>
                  <option value="classification">Classification</option>
                </select>
              </motion.div>
            )}

            {formData.target.type === "classification" && (
              <motion.div whileHover={{ scale: 1.05 }} transition={{ duration: 0.2 }}>
                <label className="block text-gray-300">Enter Classes (comma-separated)</label>
                <input
                  type="text"
                  name="classes"
                  placeholder="e.g., class1,class2,class3"
                  value={formData.classes}
                  onChange={handleChange}
                  className="w-full p-3 bg-gray-800/50 rounded-md border border-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </motion.div>
            )}

            <motion.div whileHover={{ scale: 1.05 }} transition={{ duration: 0.2 }}>
              <label className="block text-gray-300">Number of Samples</label>
              <input
                type="number"
                name="numSamples"
                value={formData.numSamples}
                onChange={handleChange}
                className="w-full p-3 bg-gray-800/50 rounded-md border border-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter number of samples"
                required
                min="1"
              />
            </motion.div>

            <motion.div whileHover={{ scale: 1.05 }} transition={{ duration: 0.2 }}>
              <label className="block text-gray-300">Output Format</label>
              <select
                name="datasetType"
                value={formData.datasetType}
                onChange={handleChange}
                className="w-full p-3 bg-gray-800/50 rounded-md border border-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="" disabled>Select a format</option>
                <option value="csv">CSV</option>
                <option value="json">JSON</option>
              </select>
            </motion.div>

            <motion.div whileHover={{ scale: 1.05 }} transition={{ duration: 0.2 }}>
              <label className="block text-gray-300">Default Distribution</label>
              <p className="text-xs text-gray-400 mb-1">Used by every feature, unless you pick a different one on a feature below.</p>
              <select
                name="distributionType"
                value={formData.distributionType}
                onChange={handleChange}
                className="w-full p-3 bg-gray-800/50 rounded-md border border-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="" disabled>Select a distribution</option>
                <option value="gaussian">Gaussian (Normal)</option>
                <option value="uniform">Uniform</option>
                <option value="exponential">Exponential</option>
                <option value="linear">Linear</option>
              </select>
            </motion.div>

            <motion.div whileHover={{ scale: 1.05 }} transition={{ duration: 0.2 }}>
              <label className="block text-gray-300">Linearity Ratio (Optional)</label>
              <input
                type="text"
                name="linearity_ratio"
                value={formData.data.linearity_ratio}
                onChange={(e) => setFormData({
                  ...formData,
                  data: { ...formData.data, linearity_ratio: e.target.value }
                })}
                className="w-full p-3 bg-gray-800/50 rounded-md border border-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., 70:30"
              />
            </motion.div>

            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-200">Features</h2>
              {formData.data.features.map((feature, index) => (
                <FeatureInput
                  key={index}
                  feature={feature}
                  index={index}
                  updateFeature={updateFeature}
                  removeFeature={removeFeature}
                  showDistribution
                />
              ))}
              <button
                type="button"
                onClick={() => addFeature(false)}
                className="bg-blue-500 px-4 py-2 rounded-md hover:bg-blue-600 text-white"
              >
                Add Feature
              </button>
            </div>

            {formData.data.type === "labeled"  && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold text-gray-200">Target Features</h2>
                {formData.target.features.map((feature, index) => (
                  <FeatureInput
                    key={index}
                    feature={feature}
                    index={index}
                    updateFeature={(index, field, value) => updateFeature(index, field, value, true)}
                    removeFeature={(index) => removeFeature(index, true)}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => addFeature(true)}
                  className="bg-blue-500 px-4 py-2 rounded-md hover:bg-blue-600 text-white"
                >
                  Add Target Feature
                </button>
              </div>
            )}

            <motion.button
              type="submit"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className="w-full p-3 bg-blue-500 rounded-md text-white font-bold text-lg hover:bg-green-600 transition duration-300"
              disabled={loading}
            >
              {loading ? "Submitting..." : "Submit"}

            </motion.button>
          </form>

          {preview && preview.rows?.length > 0 && (
            <div className="mt-6">
              <h2 className="text-lg font-semibold text-gray-200 mb-2">
                Preview (first {preview.rows.length} rows)
              </h2>
              <div className="overflow-x-auto rounded-md border border-gray-700">
                <table className="w-full text-sm text-left text-gray-300">
                  <thead className="bg-gray-800/70 text-gray-200">
                    <tr>
                      {preview.columns.map((c) => (
                        <th key={c} className="px-3 py-2 font-medium">{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.map((row, i) => (
                      <tr key={i} className="border-t border-gray-700">
                        {preview.columns.map((c) => (
                          <td key={c} className="px-3 py-2">{String(row[c])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}