import React from 'react';

/**
 * Lightweight no-op stub for ketcher-macromolecules.
 * ChemELN uses small-molecule mode exclusively (`disableMacromoleculesEditor={true}`).
 * Stubbing out ketcher-macromolecules prevents its background CoreEditor mount
 * from conflicting with ketcherProvider singletons and trims ~2.6 MB from the bundle.
 */
const MacromoleculesEditorStub: React.FC = () => null;

export const Editor = MacromoleculesEditorStub;
export default MacromoleculesEditorStub;
