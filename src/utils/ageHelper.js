// The database holds the age at registration, so the current age is that
// plus the full years since the patient was registered.
const yearsSinceRegistration = (patient) => {
  const registered = new Date(patient.created_at);
  if (!patient.created_at || isNaN(registered)) return 0;
  return Math.floor(Math.abs(new Date() - registered) / (1000 * 60 * 60 * 24 * 365.25));
};

export const getLiveAge = (patient) => {
  const age = parseInt(patient?.age, 10);
  return isNaN(age) ? '-' : age + yearsSinceRegistration(patient);
};

// Converts a current age typed in the edit form back to the age to store
export const toStoredAge = (patient, currentAge) => parseInt(currentAge, 10) - yearsSinceRegistration(patient);
