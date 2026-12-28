// The name of the game and its logo.
export const NAME = 'Whabbam!';
export const logo = () => `<h1 aria-label="${NAME}"><span>${[...'WHABBAM!'].map((c, i) => `<i style="--i:${i}">${c}</i>`).join('')}</span></h1>`;
