'use client';

import { useEffect } from 'react';
import { initializeBirthday } from './interactions';

export default function BirthdayExperience({ markup }) {
  useEffect(() => {
    document.body.classList.add('locked');
    initializeBirthday();
    return () => document.body.classList.remove('locked');
  }, []);

  return <div className="birthday-experience" dangerouslySetInnerHTML={{ __html: markup }} />;
}
