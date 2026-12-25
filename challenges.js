// The challenges and prizes. Add your own by copying a line!
//   secs: a countdown the room can watch, then the room decides if they won
//   play: a mini-game that runs in the app, which decides by itself
window.CHALLENGES = [
  { name: 'Stop the clock', text: 'Stop the clock at 7 seconds. The numbers vanish after 3, so count in your head. Within half a second wins.', play: 'clock' },
  { name: 'Find the elephant', text: 'An elephant is hiding in one of these three boxes. You get one guess.', play: 'boxes' },
  { name: 'Unwrapping frenzy', text: 'Tap the button 30 times in 6 seconds.', play: 'taps' },
  { name: 'Elephant impression', text: 'Do your best elephant, trunk and trumpet included. Win if the room applauds.', secs: 15 },
  { name: 'Hum that tune', text: 'Hum a holiday song, no words. Win if someone names it in time.', secs: 20 },
  { name: 'Straight face', text: 'Everyone tries to make you laugh. Win by not cracking a smile.', secs: 20 },
  { name: 'Reindeer roll call', text: 'Name six of Santa’s reindeer.', secs: 20 },
  { name: 'Infomercial', text: 'Pick up the nearest object and sell it to the room. Win if anyone would buy it.', secs: 30 },
  { name: 'Silent movie', text: 'Act out a holiday movie without a word. Win if someone guesses it.', secs: 40 },
  { name: 'Tongue twister', text: 'Say “sneaky Santa stole six silly socks” three times without a slip.', secs: 15 },
  { name: 'Alphabet gifts', text: 'Name a gift for every letter from A to H, in order.', secs: 25 },
  { name: 'Rhyme time', text: 'Say five words that rhyme with “sleigh”.', secs: 15 },
  { name: 'Two truths and a lie', text: 'Tell the room two truths and a lie. Win if most people pick the wrong one.', secs: 60 },
  { name: 'Rock, paper, scissors', text: 'Choose any rival. Best of three wins.', secs: 30 },
  { name: 'Movie trailer voice', text: 'Describe your breakfast like an epic movie trailer. Win if you get a laugh.', secs: 20 },
  { name: 'Mind reader', text: 'Someone secretly picks a number from 1 to 10. You get three guesses.', secs: 30 },
  { name: 'Eyes-closed artist', text: 'Draw an elephant with your eyes closed. Win if the room can tell what it is.', secs: 30 },
  { name: 'Backwards spelling', text: 'Spell “present” backwards out loud, with no writing it down.', secs: 15 },
  { name: 'Compliment storm', text: 'Give five different people a sincere compliment (or one person five).', secs: 30 },
  { name: 'Terrible joke', text: 'Tell a joke. A laugh or a groan both count as a win.', secs: 30 },
  { name: 'Carol remix', text: 'Sing a line of “Jingle Bells” as an opera star. Win if the room applauds.', secs: 20 },
  { name: 'Regift confession', text: 'Describe the worst gift you’ve ever received. Win if the room gasps or laughs.', secs: 30 },
  { name: 'Snack attack list', text: 'Name ten holiday foods.', secs: 20 },
  { name: 'Slow-motion replay', text: 'Act out opening an amazing gift in slow motion. Win if the room applauds.', secs: 15 },
];

// The starting prize list. Hosts can edit it on the setup screen.
window.PRIZES = ['Peek inside any wrapped gift', 'First pick of dessert', 'Choose the next song',
  'Someone else fetches your next drink', 'Shake any two gifts before choosing',
  'A standing ovation from everyone', 'Pick a nickname everyone must call you tonight'];
