'use client';

import React from 'react';
import { IosAboutPhoneModal } from '../contact/IosAboutPhoneModal';

interface ContactPanelProps {
  onClose: () => void;
}

export const ContactPanel: React.FC<ContactPanelProps> = ({ onClose }) => {
  return <IosAboutPhoneModal onClose={onClose} />;
};

export default ContactPanel;
