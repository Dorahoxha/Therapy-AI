
import { AppColors } from "styles/colors";
import { vs } from "react-native-size-matters";

 const cardBase = {
  width: 170,
  height: 170,
  justifyContent: "center",
  alignItems: "center",
  backgroundColor: "white",
  borderRadius: 10,
  padding: 5,
  borderWidth: 2,
  borderColor: AppColors.borderColor,
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.25,
  shadowRadius: 3.84,
  elevation: 5,
  marginBottom: vs(60),
  flex : 1,
};

export default cardBase;