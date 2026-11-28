export const LOCAL_LOGOUT_MARKER = 'stravo_local_logout';

export function canRestoreSessionAfterLogout(marker, hasOAuthCallback) {
  return marker !== '1' || hasOAuthCallback;
}

function startAttempt(action) {
  try {
    return Promise.resolve(action());
  } catch (error) {
    return Promise.reject(error);
  }
}

export async function logoutAndClearLocalSession({ revokeRemotely, clearSdkSession, clearAppSession }) {
  const remoteAttempt = startAttempt(revokeRemotely);
  const sdkAttempt = startAttempt(clearSdkSession);

  let appSessionCleared = false;
  try {
    appSessionCleared = clearAppSession() !== false;
  } catch {
    appSessionCleared = false;
  }

  const [remoteResult, sdkResult] = await Promise.allSettled([remoteAttempt, sdkAttempt]);
  return {
    remoteRevocation: remoteResult.status === 'fulfilled' && remoteResult.value?.remoteRevocation === 'confirmed'
      ? 'confirmed'
      : 'unconfirmed',
    localCredentialsCleared: appSessionCleared && sdkResult.status === 'fulfilled',
  };
}