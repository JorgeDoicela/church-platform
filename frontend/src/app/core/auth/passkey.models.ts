export interface PasskeySummary {
  id: string;
  deviceName: string;
  transports: string[];
  isBackedUp: boolean;
  createdAtUtc: string;
  lastUsedAtUtc: string | null;
}

export interface PasskeyChallengeResponse<TOptions> {
  challengeId: string;
  options: TOptions;
}

export interface WebAuthnCredentialDescriptorJson {
  type: PublicKeyCredentialType;
  id: string;
  transports?: AuthenticatorTransport[];
}

export interface WebAuthnCreationOptionsJson {
  rp: PublicKeyCredentialRpEntity;
  user: {
    id: string;
    name: string;
    displayName: string;
  };
  challenge: string;
  pubKeyCredParams: PublicKeyCredentialParameters[];
  timeout?: number;
  excludeCredentials?: WebAuthnCredentialDescriptorJson[];
  authenticatorSelection?: AuthenticatorSelectionCriteria;
  attestation?: AttestationConveyancePreference;
}

export interface WebAuthnRequestOptionsJson {
  challenge: string;
  timeout?: number;
  rpId?: string;
  allowCredentials?: WebAuthnCredentialDescriptorJson[];
  userVerification?: UserVerificationRequirement;
}

export interface WebAuthnAttestationCredentialJson {
  id: string;
  rawId: string;
  type: PublicKeyCredentialType;
  response: {
    attestationObject: string;
    clientDataJSON: string;
    transports?: string[];
  };
  clientExtensionResults: AuthenticationExtensionsClientOutputs;
}

export interface WebAuthnAssertionCredentialJson {
  id: string;
  rawId: string;
  type: PublicKeyCredentialType;
  response: {
    authenticatorData: string;
    clientDataJSON: string;
    signature: string;
    userHandle: string | null;
  };
  clientExtensionResults: AuthenticationExtensionsClientOutputs;
}
