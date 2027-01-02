import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { clearAuthSession } from "@/store/slices/authSlice";

export type NotificationFilterTab = "all" | "pending" | "callbacks";

export interface NotificationsUiState {
  isDrawerOpen: boolean;
  activeFilter: NotificationFilterTab;
  sseConnected: boolean;
  activeCallbackNotifId: number | null;
}

const initialState: NotificationsUiState = {
  isDrawerOpen: false,
  activeFilter: "all",
  sseConnected: false,
  activeCallbackNotifId: null,
};

const notificationsSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {
    openNotificationsDrawer(state) {
      state.isDrawerOpen = true;
    },
    closeNotificationsDrawer(state) {
      state.isDrawerOpen = false;
      state.activeCallbackNotifId = null;
    },
    setNotificationFilter(state, action: PayloadAction<NotificationFilterTab>) {
      state.activeFilter = action.payload;
    },
    setSseConnected(state, action: PayloadAction<boolean>) {
      state.sseConnected = action.payload;
    },
    setActiveCallbackNotifId(state, action: PayloadAction<number | null>) {
      state.activeCallbackNotifId = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(clearAuthSession, () => initialState);
  },
});

export const {
  openNotificationsDrawer,
  closeNotificationsDrawer,
  setNotificationFilter,
  setSseConnected,
  setActiveCallbackNotifId,
} = notificationsSlice.actions;

export const notificationsReducer = notificationsSlice.reducer;
