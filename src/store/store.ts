import { configureStore, type Middleware } from "@reduxjs/toolkit";
import { baseApi } from "@/api/client";
import { broadcastTagInvalidation } from "@/lib/crossTabSync";
import { authReducer } from "@/store/slices/authSlice";
import { notificationsReducer } from "@/store/slices/notificationsSlice";

const crossTabMutationMiddleware: Middleware = () => (next) => (action) => {
  const result = next(action);
  if (
    typeof action === "object" &&
    action !== null &&
    "type" in action &&
    typeof (action as { type: unknown }).type === "string" &&
    (action as { type: string }).type.startsWith(`${baseApi.reducerPath}/`) &&
    (action as { type: string }).type.endsWith("/executeMutation/fulfilled")
  ) {
    broadcastTagInvalidation();
  }
  return result;
};

export function makeStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      notifications: notificationsReducer,
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware()
        .concat(baseApi.middleware)
        .concat(crossTabMutationMiddleware),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
