exports.checkInvalidFields = (body, ...allowedFields) => {
  const invalidFields = Object.keys(body).filter(
    (key) => !allowedFields.includes(key),
  );
  return invalidFields;
};
