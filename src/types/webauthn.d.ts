// src/types/webauthn.d.ts
// Declaración de tipos para WebAuthn API
// NOTA: Los tipos básicos (PublicKeyCredentialType, AuthenticatorTransport,
// UserVerificationRequirement, AttestationConveyancePreference,
// ResidentKeyRequirement) ya están en lib.dom.d.ts. No redeclararlos.

interface PublicKeyCredentialCreationOptions {
  challenge: BufferSource;
  rp: PublicKeyCredentialRpEntity;
  user: PublicKeyCredentialUserEntity;
  pubKeyCredParams: PublicKeyCredentialParameters[];
  authenticatorSelection?: AuthenticatorSelectionCriteria;
  timeout?: number;
  attestation?: AttestationConveyancePreference;
  excludeCredentials?: PublicKeyCredentialDescriptor[];
}

interface PublicKeyCredentialRequestOptions {
  challenge: BufferSource;
  rpId?: string;
  allowCredentials?: PublicKeyCredentialDescriptor[];
  timeout?: number;
  userVerification?: UserVerificationRequirement;
}

interface PublicKeyCredentialDescriptor {
  type: PublicKeyCredentialType;
  id: BufferSource;
  transports?: AuthenticatorTransport[];
}