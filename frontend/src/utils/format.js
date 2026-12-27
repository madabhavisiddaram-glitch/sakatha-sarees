export const rupees = (value) => `₹${Number(value).toLocaleString('en-IN')}`;

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const numberWord = (value) => WORDS[value] ?? String(value);

export const telHref = (phone) => `tel:${phone.replace(/[^\d+]/g, '')}`;

export const whatsappHref = (number, message) => `https://wa.me/${number}?text=${encodeURIComponent(message)}`;

export const instagramHref = (username) => `https://www.instagram.com/${username ? `${username}/` : ''}`;

export const scrollBehavior = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
