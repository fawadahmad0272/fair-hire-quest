import { useParams, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../../api";
import Spinner from "../../components/employerDashboard/Spinner";

export default function ApplicantProfile() {
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const status = queryParams.get("status");

  const { jobId, userId } = useParams();

  // Preloaded data from Link state
  const preloadedParsedData = location.state?.parsedData || null;

  const [applicant, setApplicant] = useState(
    preloadedParsedData ? { parsed_data: preloadedParsedData } : null
  );
  const [loading, setLoading] = useState(!preloadedParsedData); // agar data hai to loading false
  const [error, setError] = useState("");
  const [isHired, setIsHired] = useState(false);

  useEffect(() => {
    if (preloadedParsedData) return; // no need to fetch again

    const fetchApplicant = async () => {
      try {
        const res = await api.get(`/employer/applicant/${jobId}/${userId}`);
        console.log("Full API data:", res.data);
        console.log("parsed_data from API:", res.data.parsed_data);
        setApplicant(res.data);
      } catch (err) {
        setError("Failed to load applicant profile");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchApplicant();
  }, [jobId, userId, preloadedParsedData]);

  if (loading) return <Spinner />;
  if (error) return <p className="text-red-500 text-center mt-6">{error}</p>;
  if (!applicant)
    return (
      <p className="text-gray-500 text-center mt-6">No applicant data found.</p>
    );
  const parsed = applicant.parsed_data || {};
  console.log("Full parsed_data:", parsed);

  console.log("🔍 Parsed Projects", parsed.projects);
  console.log("📚 Education", parsed.education);
  console.log("👨‍💼 Experience", parsed.experience);
  console.log("📜 Certifications", parsed.certifications);

  return (
    <div className="bg-gradient-to-r from-blue-50 to-teal-50 min-h-screen py-10 px-4">
      <div className="max-w-3xl mx-auto bg-white shadow-lg rounded-xl p-8">
        {/* Avatar & Info */}
        <div className="flex items-center gap-6 mb-8">
          <img
            src={
              applicant.avatarUrl ||
              "https://cdn-icons-png.flaticon.com/512/149/149071.png"
            }
            alt="avatar"
            className="w-24 h-24 rounded-full object-cover border-2 border-blue-300 shadow"
          />
          <div>
            <h2 className="text-2xl font-bold text-gray-800">
              {applicant.name}
            </h2>
            <p className="text-gray-600">{applicant.email || "Email hidden"}</p>
            {applicant.phone && (
              <p className="text-gray-700">{applicant.phone}</p>
            )}
            <div className="mt-3">
              <a
                href={`/chat/${userId}`}
                className="inline-block px-4 py-1 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 transition"
              >
                💬 Message
              </a>
            </div>
          </div>
        </div>

        {/* Render parsed resume data */}
        {parsed.skills?.length > 0 && (
          <Section title="Skills">
            <div className="flex flex-wrap gap-2">
              {parsed.skills.map((skill, i) => (
                <span
                  key={i}
                  className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-full"
                >
                  {skill}
                </span>
              ))}
            </div>
          </Section>
        )}

        {/* Education */}
        {Array.isArray(parsed.education) && parsed.education.length > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              Education:
            </h3>
            <ul className="list-disc list-inside text-gray-700">
              {parsed.education.map((edu, idx) => {
                const degree =
                  typeof edu.degree === "string"
                    ? edu.degree
                    : JSON.stringify(edu.degree);
                const institution =
                  typeof edu.institution === "string"
                    ? edu.institution
                    : JSON.stringify(edu.institution);
                const year =
                  typeof edu.year === "string" || typeof edu.year === "number"
                    ? edu.year
                    : JSON.stringify(edu.year);

                return (
                  <li key={idx}>
                    {degree} at {institution} ({year})
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Experience */}
        {Array.isArray(parsed.experience) && parsed.experience.length > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              Experience:
            </h3>
            <ul className="list-disc list-inside text-gray-700">
              {parsed.experience.map((exp, idx) => {
                const title =
                  typeof exp.title === "string"
                    ? exp.title
                    : JSON.stringify(exp.title);
                const company =
                  typeof exp.company === "string"
                    ? exp.company
                    : JSON.stringify(exp.company);
                const years =
                  typeof exp.years === "string" || typeof exp.years === "number"
                    ? exp.years
                    : JSON.stringify(exp.years);

                return (
                  <li key={idx}>
                    {title} at {company} ({years} years)
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Certifications */}
        {parsed.certifications?.length > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              Certifications:
            </h3>
            <ul className="list-disc list-inside text-gray-700">
              {parsed.certifications.map((cert, idx) => (
                <li key={idx}>
                  {typeof cert === "string" ? cert : JSON.stringify(cert)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Languages */}
        {parsed.languages?.length > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              Languages:
            </h3>
            <p className="text-gray-700">{parsed.languages.join(", ")}</p>
          </div>
        )}

        {/* Projects */}
        {parsed.projects?.length > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              Projects:
            </h3>
            <ul className="list-disc list-inside text-gray-700">
              {parsed.projects.map((proj, idx) => {
                const projectName =
                  typeof proj.name === "string"
                    ? proj.name
                    : JSON.stringify(proj.name);

                const projectDesc =
                  typeof proj.description === "string"
                    ? proj.description
                    : JSON.stringify(proj.description);

                return (
                  <li key={proj._id || idx}>
                    <span className="font-medium">{projectName}</span>:{" "}
                    {projectDesc}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="mb-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-2">{title}:</h3>
      {children}
    </div>
  );
}
