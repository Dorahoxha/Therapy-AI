import API from "./axios";

const testProtectedEndpoint = async () => {
  try {
    const response = await API.get("Test/protected");
    console.log("Protected data:", response.data);
  } catch (err: any) {
    console.error("Error accessing protected endpoint:", err.response?.data || err.message);
  }
};
