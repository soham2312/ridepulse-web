import { configureStore } from "@reduxjs/toolkit";
import { baseApi } from "@/api/client";
import { authReducer } from "@/store/slices/authSlice";
import { notificationsReducer } from "@/store/slices/notificationsSlice";

export function makeStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      notifications: notificationsReducer,
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(baseApi.middleware),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
