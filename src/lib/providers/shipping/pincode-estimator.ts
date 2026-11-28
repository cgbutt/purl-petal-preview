import type { PincodeValidationResult } from "./types";

export function estimateIndiaPincode(pincode: string): PincodeValidationResult {
  const clean = pincode.trim().replace(/\s+/g, "");
  if (!/^[1-9]\d{5}$/.test(clean)) {
    return {
      valid: false,
      estimatedTransitDays: 4,
      source: "ESTIMATOR",
      message: "Please enter a valid 6-digit Indian PIN code.",
    };
  }

  const firstTwo = clean.slice(0, 2);
  let state = "India";
  let city = "Standard Serviceable Area";
  let estimatedTransitDays = 4;

  switch (firstTwo) {
    case "11":
      state = "Delhi (NCR)";
      city = "New Delhi";
      estimatedTransitDays = 3;
      break;
    case "12":
    case "13":
      state = "Haryana";
      city = "Gurugram / Faridabad";
      estimatedTransitDays = 3;
      break;
    case "20":
    case "21":
    case "22":
      state = "Uttar Pradesh";
      city = "Noida / Lucknow";
      estimatedTransitDays = 4;
      break;
    case "30":
    case "31":
      state = "Rajasthan";
      city = "Jaipur";
      estimatedTransitDays = 4;
      break;
    case "38":
    case "39":
      state = "Gujarat";
      city = "Ahmedabad / Surat";
      estimatedTransitDays = 3;
      break;
    case "40":
    case "41":
      state = "Maharashtra";
      city = "Mumbai / Pune";
      estimatedTransitDays = 2;
      break;
    case "50":
      state = "Telangana";
      city = "Hyderabad";
      estimatedTransitDays = 3;
      break;
    case "56":
    case "57":
      state = "Karnataka";
      city = "Bengaluru";
      estimatedTransitDays = 2;
      break;
    case "60":
      state = "Tamil Nadu";
      city = "Chennai";
      estimatedTransitDays = 3;
      break;
    case "68":
    case "69":
      state = "Kerala";
      city = "Kochi / Thiruvananthapuram";
      estimatedTransitDays = 4;
      break;
    case "70":
      state = "West Bengal";
      city = "Kolkata";
      estimatedTransitDays = 4;
      break;
    case "78":
    case "79":
      state = "North East India";
      city = "Guwahati / Shillong";
      estimatedTransitDays = 6;
      break;
    default:
      state = "India";
      city = "Domestic Delivery Zone";
      estimatedTransitDays = 5;
  }

  return {
    valid: true,
    state,
    city,
    estimatedTransitDays,
    source: "ESTIMATOR",
    message: `Estimated courier transit to ${city}, ${state}: ${estimatedTransitDays}–${estimatedTransitDays + 1} business days after dispatch.`,
  };
}
