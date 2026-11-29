export interface TimeGreeting {
  heading: string;
  subtitle: string;
}

export function getTimeGreeting(date: Date, hasContinueTrack: boolean, trackCount: number): TimeGreeting {
  const hour = date.getHours();

  let heading = 'Good night.';
  let defaultSub = 'Quiet listening for late hours.';

  if (hour >= 5 && hour < 12) {
    heading = 'Good morning.';
    defaultSub = 'A little music for your morning.';
  } else if (hour >= 12 && hour < 17) {
    heading = 'Good afternoon.';
    defaultSub = 'A little music for your day.';
  } else if (hour >= 17 && hour < 21) {
    heading = 'Good evening.';
    defaultSub = 'Your music is ready.';
  }

  let subtitle = defaultSub;
  if (trackCount === 0) {
    subtitle = 'Import local tracks to begin.';
  } else if (hasContinueTrack) {
    subtitle = 'Pick up where you left off.';
  }

  return { heading, subtitle };
}

