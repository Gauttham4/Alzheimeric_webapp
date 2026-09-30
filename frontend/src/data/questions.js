// Single source of truth for the assessment, used by the patient quiz and the doctor's review screen
const questions = [
  {
    question: "Is it morning or afternoon or evening?\n\nஇது காலை, மதியம் அல்லது மாலைதானா?"
  },
  {
    question: "What day of the week is today?\n\nஇன்று வாரத்தின் எந்த நாளாகும்?"
  },
  {
    question: "What date is it today?\n\nஇன்று என்ன தேதி?"
  },
  {
    question: "Which month is today?\n\nஇன்றைய மாதம் எது?"
  },
  {
    question: "What season of the year is this?\n\nஇது ஆண்டின் எந்த பருவமாகும்?"
  },
  {
    question: "Under which post office does your village come?\n\nஉங்கள் கிராமம் எந்த தபாலகத்தில் உள்ளது?"
  },
  {
    question: "Which district does your village fall under?\n\nஉங்கள் கிராமம் எந்த மாவட்டத்தில் உள்ளது?"
  },
  {
    question: "Which village are you from?\n\nநீங்கள் எந்த கிராமத்தைச் சேர்ந்தவர்?"
  },
  {
    question: "What is your phone number?\n\nஉங்கள் தொலைபேசி எண் என்ன?"
  },
  {
    question: "Which place is this?\n\nஇது எந்த இடம்?"
  },
  {
    question: "I went to Delhi and brought three things - pot, car, and coin. Can you tell me what are the three things I brought from Delhi?\n\nநான் டெல்லி சென்றேன், மூன்று பொருட்களை கொண்டுவந்தேன் - மண் பானை, கார், நாணயம். டெல்லியில் இருந்து நான் எதை எடுத்து வந்தேன் என்று கூற முடியுமா?",
    images: ["pot.png", "car.png", "coin.jpg"]
  },
  {
    question: "Now can you tell me the names of the days of the week starting from Sunday?\n\nஇப்போது ஞாயிற்றுக்கிழமை முதல் வாரத்தின் நாட்களின் பெயர்களை கூற முடியுமா?"
  },
  {
    question: "Now can you tell me the names of the days backward?\n\nஇப்போது வாரத்தின் நாட்களின் பெயர்களை பின்னோக்கி கூற முடியுமா?"
  },
  {
    question: "What are the names of the three things which I told you that I brought from Delhi?\n\nடெல்லியில் இருந்து நான் எதை எடுத்து வந்தேன் என்று கூறிய மூன்று பொருட்களின் பெயர்கள் என்ன?"
  },
  {
    question: "Can you tell me these objects?\n\nஇந்த பொருட்களை நீங்கள் சொல்ல முடியுமா?",
    images: ["watch.jpg", "pen.jpg"]
  },
  {
    question: "Now I am going to say something, listen carefully and repeat it exactly as I say: 'Neither this nor that.'\n\nநான் இப்போது ஒரு செய்தியைச் சொல்லப் போகிறேன், கவனமாக கேளுங்கள், நான் சொல்வதைக் கேட்டு அதேபடி துல்லியமாக கூறுங்கள்: 'இது அல்ல, அது அல்ல.'"
  }
];

export default questions;
