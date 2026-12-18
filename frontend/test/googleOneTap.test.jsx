import { describe, expect, test, vi, beforeEach, afterEach } from "vitest";
import { render, waitFor } from "@testing-library/react";

const mockLoginWithGoogleOneTap = vi.fn();
const mockGoogleConfig = vi.fn();

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: null,
    loginWithGoogleOneTap: mockLoginWithGoogleOneTap,
  }),
}));

vi.mock("../src/lib/apiClient", () => ({
  authApi: {
    googleConfig: (...args) => mockGoogleConfig(...args),
  },
}));

import GoogleOneTap, {
  __resetGoogleOneTapCacheForTests,
} from "../src/components/auth/GoogleOneTap";

describe("GoogleOneTap", () => {
  let initializeMock;
  let promptMock;
  let cancelMock;

  beforeEach(() => {
    __resetGoogleOneTapCacheForTests();
    mockLoginWithGoogleOneTap.mockReset();
    mockGoogleConfig.mockReset();

    initializeMock = vi.fn();
    promptMock = vi.fn();
    cancelMock = vi.fn();

    window.google = {
      accounts: {
        id: {
          initialize: initializeMock,
          prompt: promptMock,
          cancel: cancelMock,
        },
      },
    };
  });

  afterEach(() => {
    delete window.google;
  });

  test("initializes GIS One Tap from server clientId, submits credential, and cancels on unmount", async () => {
    mockGoogleConfig.mockResolvedValue({
      enabled: true,
      clientId: "client-id-from-backend.apps.googleusercontent.com",
    });
    const fakeUser = { id: "u1", email: "trail@example.com", profileComplete: false };
    mockLoginWithGoogleOneTap.mockResolvedValue(fakeUser);

    const onStart = vi.fn();
    const onSuccess = vi.fn();

    const { unmount } = render(
      <GoogleOneTap context="signin" onStart={onStart} onSuccess={onSuccess} />,
    );

    await waitFor(() => {
      expect(initializeMock).toHaveBeenCalledTimes(1);
    });

    expect(initializeMock).toHaveBeenCalledWith(
      expect.objectContaining({
        client_id: "client-id-from-backend.apps.googleusercontent.com",
        context: "signin",
        use_fedcm_for_prompt: true,
      }),
    );
    expect(promptMock).toHaveBeenCalledTimes(1);

    const configArg = initializeMock.mock.calls[0][0];
    await configArg.callback({ credential: "mock-google-id-jwt" });

    expect(onStart).toHaveBeenCalledTimes(1);
    expect(mockLoginWithGoogleOneTap).toHaveBeenCalledWith("mock-google-id-jwt");
    expect(onSuccess).toHaveBeenCalledWith(fakeUser);

    unmount();
    expect(cancelMock).toHaveBeenCalled();
  });

  test("does not initialize or prompt when Google client ID is unavailable", async () => {
    mockGoogleConfig.mockResolvedValue({ enabled: false, clientId: null });

    render(<GoogleOneTap />);

    await waitFor(() => {
      expect(mockGoogleConfig).toHaveBeenCalledTimes(1);
    });

    expect(initializeMock).not.toHaveBeenCalled();
    expect(promptMock).not.toHaveBeenCalled();
  });
});
