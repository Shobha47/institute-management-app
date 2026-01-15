// // src/hooks/useCreateUser.ts
// import { useMutation } from "@tanstack/react-query";
// import { createUser } from "@/lib/api";
// import { useRouter } from "next/navigation";

// export const useCreateUser = () => {
//     const route = useRouter();
//   return useMutation({
//     mutationFn: createUser,
//     onSuccess: (data) => {
//       console.log("Login SuccessFul:", data);
//       // You can invalidate queries or show toasts here

//       sessionStorage.setItem("token", data.token);

//       if(data) {
//         route.push('/dashboard');
//       }
//     },
//     onError: (error) => {
//       console.error("Error creating user:", error);
//     },
//   });
// };

// import { useMutation } from '@tanstack/react-query';
// import { createUser } from '@/lib/api';
// import { useRouter } from 'next/navigation';
// import { useDispatch } from 'react-redux';
// import { setToken, setUser } from '@/store/slices/authSlice';

// export const useCreateUser = () => {
//   const router = useRouter();
//   const dispatch = useDispatch();

//   return useMutation({
//     mutationFn: createUser,
//     onSuccess: (data) => {
//       console.log('Login SuccessFul:', data);
//       dispatch(setUser(data))
//       console.log("Get User Data in Login and Saved in Redux:", data);
//       dispatch(setToken(data.token)); // save token to redux + sessionStorage
//       router.push('/dashboard');
//     },
//     onError: (error) => {
//       console.log("error in login", error.message);
//       console.error('Error login user:', error);
//     },
//   });
// };

import { useMutation } from "@tanstack/react-query";
import { createUser } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import {
  setTenant,
  setToken,
  setUser,
  setLoading,
} from "@/store/slices/authSlice";
import Cookies from "js-cookie";

export const useCreateUser = () => {
  const router = useRouter();
  const dispatch = useDispatch();

  return useMutation({
    mutationFn: createUser,
    // mutationFn: async () => {

    //       dispatch(setLoading(true));

    //       await createUser;

    //     },
    onSuccess: (data) => {
      console.log("Login Successful:", data);

      // Save user + token to Redux
      dispatch(setUser(data));

      dispatch(setToken(data.token));

      // ✅ Save token for persistence (optional)
      sessionStorage.setItem("token", data.token);

      // 👉 Save token in cookies
      Cookies.set("token", data.token, {
        expires: 7, // cookie expiry 7 days
        secure: true, // only over HTTPS
        sameSite: "strict", // prevents CSRF
      });

      console.log("JWT stored in cookie:", Cookies.get("token"));

      console.log("Get User Data in Login and Saved in Redux:", data);

      // ✅ Role-based redirect logic
      if (data.role === "MASTER_ADMIN") {
        router.push("/master-dashboard");
      } else {
        router.push("/dashboard");
      }
    },
    onError: (error: any) => {
      console.error("Error logging in user:", error);
      console.log("error in login", error.message);
    },
  });
};
