// Turns the part names of the model into muscle names.
const SOFT=/tendon|tract|fascia\b|retinaculum|linea alba|arch|tarsus|trochlea|platysma/i;
const SAME={'External abdominal oblique':'External oblique','Internal abdominal oblique':'Internal oblique',Bucinator:'Buccinator'};

export const isSoft=n=>SOFT.test(n);
export function muscleOf(raw){
  let s=raw.replace(/ \(\d\)$/,'').replace(/[()]/g,'').replace(/\b(left|right) /gi,'')
    .replace(/^.*\b(?:heads?|parts?|belly|set|layer) of /i,'').replace(/ muscles?\b/i,'').trim();
  s=s[0].toUpperCase()+s.slice(1);
  return SAME[s]||s;
}
