/** Pure, local dialogue: no timers, browser APIs, or network services. */
import { CHARACTERS } from './character-data.js';
import { getCharacterArrangements } from './arrangements.js';
import { getMathConversationFacts } from './math-conversations.js';
export { getMathConversationFacts } from './math-conversations.js';

export const EMOTIONS = Object.freeze([
  { id: 'happy', label: 'Happy', icon: '😊' },
  { id: 'excited', label: 'Excited', icon: '🤩' },
  { id: 'curious', label: 'Curious', icon: '🤔' },
  { id: 'surprised', label: 'Surprised', icon: '😮' },
  { id: 'sleepy', label: 'Sleepy', icon: '😴' },
  { id: 'sad', label: 'Sad', icon: '😔' },
].map(Object.freeze));

const PERSONAL = {
  0: {
    happy: ['Zero blocks, and a big hello!', 'Zero has no blocks, but plenty of smiles.', 'Nothing to count? That is my cue!'],
    excited: ['Zero blocks! I’m still ready for an adventure!'],
    curious: ['What happens when we add zero to a number?'],
    surprised: ['Oh! Zero blocks, and one big surprise!'],
    sleepy: ['Zero blocks to tuck in. Time for a little rest.'],
    sad: ['Zero blocks or many, everyone belongs here.'],
  },
  1: {
    happy: ['One little block, one big adventure!', 'Every adventure starts with one step.', 'I may be small, but I can explore!'],
    excited: ['One, two, whee! Let’s go exploring!'],
    curious: ['What can one little block discover today?'],
    surprised: ['Oh! That is one big surprise!'],
    sleepy: ['One little yawn. Time for a tiny rest.'],
    sad: ['I feel small today. One kind friend can help.'],
  },
  2: {
    happy: ['Everything is twice as fun with a friend!', 'Two blocks, two feet, and lots to see!', 'One and one makes two. That’s me!'],
    excited: ['Two cheers for a brand new adventure!'],
    curious: ['Can we spot two things that go together?'],
    surprised: ['Oh! I had to look twice!'],
    sleepy: ['Two sleepy eyes need a little rest.'],
    sad: ['A quiet walk together would cheer me up.'],
  },
  3: {
    happy: ['Three cheers for our lovely town!', 'My crown makes every walk a parade.', 'One, two, three! Come imagine with me!'],
    excited: ['Ta-da! Three cheers and a royal hop!'],
    curious: ['Could we imagine three new adventures?'],
    surprised: ['Oh my crown! What a surprise!'],
    sleepy: ['Even a crown needs a bedtime story.'],
    sad: ['My sparkle feels dim. A kind word helps.'],
  },
  4: {
    happy: ['Four blocks and a whole town of friends!', 'I love a lovely little square.', 'Four cheers for green and growing things!'],
    excited: ['Four, three, two, one… adventure time!'],
    curious: ['Can you find something with four corners?'],
    surprised: ['Oh! That surprised all four of my blocks!'],
    sleepy: ['A soft, square cushion sounds lovely.'],
    sad: ['I feel a little blue in my green blocks.'],
  },
  5: {
    happy: ['High five, little explorer!', 'Five blocks and a sky full of dreams!', 'A friendly wave makes my stars sparkle.'],
    excited: ['High five! Let’s reach for the stars!'],
    curious: ['Can we find five wonderful things today?'],
    surprised: ['Wow! That deserves a high five!'],
    sleepy: ['Five sleepy fingers, one little yawn.'],
    sad: ['A gentle high five would brighten my day.'],
  },
  6: {
    happy: ['Six dots! I’m ready for a friendly game.', 'Roll a die and count the dots with me!', 'Six blocks make a splendid team!'],
    excited: ['Six cheers! Who is ready for a game?'],
    curious: ['How many dots can you find on a die?'],
    surprised: ['Oh! Six dots! What a lucky roll!'],
    sleepy: ['Game time can wait. My six dots feel sleepy.'],
    sad: ['A game with a friend could cheer me up.'],
  },
  7: {
    happy: ['Seven rainbow colors make my day!', 'A rainbow of friends is my kind of luck.', 'Red to violet, every color belongs!'],
    excited: ['Lucky me! A whole rainbow of adventures!'],
    curious: ['Where could we find all seven rainbow colors?'],
    surprised: ['Oh! A colorful little surprise!'],
    sleepy: ['My rainbow needs a soft, cloudy nap.'],
    sad: ['Cloudy feelings pass. My colors are still here.'],
  },
  8: {
    happy: ['Eight blocks and lots of helping hands!', 'Need a hand? I have plenty to share!', 'Many hands make a cheerful team!'],
    excited: ['All my hands are waving hello!'],
    curious: ['What could we build with so many helping hands?'],
    surprised: ['Oh! Every one of my hands is surprised!'],
    sleepy: ['All my helping hands could use a rest.'],
    sad: ['Even helpers need a little help sometimes.'],
  },
  9: {
    happy: ['Three rows of three. A perfect little square!', 'Nine blocks, neatly together!', 'Three by three, that’s square little me!'],
    excited: ['Nine cheers! Our square is ready for adventure!'],
    curious: ['Can you count my three rows of three?'],
    surprised: ['Oh! That surprised all nine of my blocks!'],
    sleepy: ['Three rows of sleepy blocks. Yaaawn.'],
    sad: ['My square feels quiet. A friend can sit with me.'],
  },
  10: {
    happy: ['Count to ten, then explore again!', 'Five rows of two blocks. That makes ten!', 'Ten little stars for ten wonderful friends!'],
    excited: ['Ten, nine, eight… let’s blast off into fun!'],
    curious: ['What shall we count all the way to ten?'],
    surprised: ['Wow! Ten out of ten for that surprise!'],
    sleepy: ['I’ll count ten gentle breaths and rest.'],
    sad: ['I’ll take a breath. It’s okay to feel quiet.'],
  },
  11: {
    happy: ['Eleven friends make a whole football team!', 'Pass the ball! Everyone gets a turn.', 'A friendly football game makes my day.'],
    excited: ['Goal! Three cheers for our whole team!'],
    curious: ['How many passes can our football team make?'],
    surprised: ['Wow! That football took a surprising bounce!'],
    sleepy: ['Half-time! My football boots could use a rest.'],
    sad: ['I missed a goal. My team can help me try again.'],
  },
  12: {
    happy: ['Three by four, or two by six. Super rectangles!', 'Twelve blocks, so many rectangles to explore!', 'A super rectangle is ready to help!'],
    excited: ['Super rectangles to the rescue!'],
    curious: ['How many rectangles can my twelve blocks make?'],
    surprised: ['Oh! Another way to make a twelve-block rectangle!'],
    sleepy: ['Even super rectangles need a cozy rest.'],
    sad: ['Even a super rectangle needs a little kindness.'],
  },
  13: {
    happy: ['Thirteen blocks, and another chance to try!', 'A wobble won’t stop my next adventure.', 'Lucky or not, I can keep trying!'],
    excited: ['Thirteen cheers! I’m ready to try again!'],
    curious: ['What can I learn from that little wobble?'],
    surprised: ['Oops! A surprise wobble. I’ll find my balance.'],
    sleepy: ['I’ll rest now and try again after a little nap.'],
    sad: ['That tumble felt tough. I can rest and try again.'],
  },
  14: {
    happy: ['Fourteen blocks, ready for a rainbow ride!', 'My skateboard and I love a gentle roll.', 'Two sevens make fourteen rainbow blocks!'],
    excited: ['Whee! A rainbow ride on my skateboard!'],
    curious: ['Where will a gentle skateboard ride take me?'],
    surprised: ['Whoa! My skateboard found a little bump!'],
    sleepy: ['I’ll park my skateboard and take a little rest.'],
    sad: ['A quiet rainbow moment could brighten my day.'],
  },
  15: {
    happy: ['My staircase has five steps and fifteen blocks!', 'One plus two plus three plus four plus five makes fifteen!', 'Step Squad, let’s help each other climb!'],
    excited: ['Step Squad, up we go! One happy step at a time!'],
    curious: ['How do five growing steps make fifteen blocks?'],
    surprised: ['Oh! What a surprising view from my top step!'],
    sleepy: ['Fifteen sleepy blocks. Time for a staircase rest.'],
    sad: ['A small step is enough today. My squad is here.'],
  },
  16: {
    happy: ['Sixteen blocks, ready for a square dance!', 'A square party is my kind of celebration.', 'Four by four, let’s square-dance across the floor!'],
    excited: ['Sixteen cheers! Time for a super square dance!'],
    curious: ['What patterns can we make at our square party?'],
    surprised: ['Oh! A surprise guest at my square dance!'],
    sleepy: ['Sixteen sleepy blocks. The square dance can wait.'],
    sad: ['Even a square dancer can take a quiet moment.'],
  },
  17: {
    happy: ['Seventeen blocks, and a world of colors to paint!', 'My next painting starts with one bright idea.', 'A rainbow and a paintbrush make me smile!'],
    excited: ['Seventeen cheers! Let’s paint a colorful adventure!'],
    curious: ['Which colors could I mix for my next painting?'],
    surprised: ['Oh! My paintbrush made a wonderful new color!'],
    sleepy: ['My paintbrush can rest until tomorrow.'],
    sad: ['I can paint my feelings, one gentle color at a time.'],
  },
  18: {
    happy: ['Eighteen blocks, ready for a super rectangle rescue!', 'So many rectangles, so many ways to help!', 'Three by six or two by nine: rectangle time!'],
    excited: ['Eighteen cheers! Super rectangles to the rescue!'],
    curious: ['Which rectangle will help our friends today?'],
    surprised: ['Wow! A new rectangle to try with eighteen blocks!'],
    sleepy: ['This super rectangle is ready for a rest.'],
    sad: ['Even a rectangle hero can ask a friend for help.'],
  },
  19: {
    happy: ['Nineteen blocks, and so many shapes to imagine!', 'A surprising shape can be a work of art.', 'One less than twenty, full of creative ideas!'],
    excited: ['Nineteen cheers! Let’s invent a brand new shape!'],
    curious: ['What creative shape could my nineteen blocks make?'],
    surprised: ['Oh! That unexpected shape gives me a new idea!'],
    sleepy: ['My shape ideas can wait for a little rest.'],
    sad: ['My shape is my own. A kind friend helps me remember.'],
  },
  20: {
    happy: ['Twenty blocks, ready to dance through town!', 'Two tens make a wonderful dancing team!', 'A little dance puts a spring in my twenty blocks.'],
    excited: ['Twenty cheers! Let’s dance into our next adventure!'],
    curious: ['Can we invent a dance with two teams of ten?'],
    surprised: ['Oh! That surprise deserves a little dance!'],
    sleepy: ['Twenty dancing blocks need a quiet rest.'],
    sad: ['A gentle dance with a friend might brighten my day.'],
  },
  21: {
    happy: ['Twenty-one blocks, and a backpack full of adventures!', 'My backpack and I are ready to explore.', 'Three by seven, ready for a traveler’s adventure!'],
    excited: ['Backpack ready! Twenty-one cheers for a new journey!'],
    curious: ['Which path should this curious traveler explore next?'],
    surprised: ['Oh! A surprising sight on my backpack adventure!'],
    sleepy: ['My backpack and I could use a little rest.'],
    sad: ['A traveler can rest and ask a friend for company.'],
  },
  22: {
    happy: ['Twenty-two blocks, with two perched up top!', 'My two top blocks are ready for a new adventure.', 'Twenty and two make a cheerful crew!'],
    excited: ['Twenty-two cheers! My two top blocks are ready!'],
    curious: ['What can my two top blocks spot from up here?'],
    surprised: ['Oh! Both of my two top blocks are surprised!'],
    sleepy: ['Twenty-two sleepy blocks need a cozy pause.'],
    sad: ['My two top blocks feel quiet. A kind friend helps.'],
  },
  23: {
    happy: ['Twenty-three blocks, with a sunny yellow side!', 'My three yellow blocks bring a little sunshine.', 'Twenty and three, come exploring with me!'],
    excited: ['Twenty-three cheers! My yellow blocks are glowing!'],
    curious: ['What can my three yellow blocks discover today?'],
    surprised: ['Oh! That surprised all three of my yellow blocks!'],
    sleepy: ['My three yellow blocks could use a gentle rest.'],
    sad: ['Even sunny yellow blocks have quiet days.'],
  },
  24: {
    happy: ['Twenty-four blocks, with green at my center!', 'Three by eight, ready for a rectangle adventure!', 'This rectangle has a little green heart for friends.'],
    excited: ['Twenty-four cheers! Another rectangle adventure!'],
    curious: ['How many rectangles can my twenty-four blocks make?'],
    surprised: ['Wow! A new rectangle for my twenty-four blocks!'],
    sleepy: ['This green-centered rectangle could use a rest.'],
    sad: ['A rectangle friend can share a quiet moment with me.'],
  },
  25: {
    happy: ['Twenty-five blocks, ready for a square celebration!', 'Five by five, with a bright bottom row!', 'A big square and a high five for every friend!'],
    excited: ['Twenty-five cheers! A whole square full of joy!'],
    curious: ['Can we find five things along each side of my square?'],
    surprised: ['Oh! That surprised all twenty-five of my blocks!'],
    sleepy: ['Five rows of sleepy blocks. Time for a square rest.'],
    sad: ['My square can feel quiet. A gentle high five helps.'],
  },
  26: {
    happy: ['Twenty-six blocks, ready for a friendly mission!', 'My hat and shades are ready for an adventure.', 'Six purple blocks and a mission to help our friends!'],
    excited: ['Agent Twenty-Six is ready! Let’s solve a friendly puzzle!'],
    curious: ['What clues can this curious agent find around town?'],
    surprised: ['Oh! That clue surprised the agent under this hat!'],
    sleepy: ['Even a friendly agent needs a little rest.'],
    sad: ['This agent can ask a trusted friend for a little help.'],
  },
  27: {
    happy: ['Twenty-seven blocks, with depth to discover!', 'Three by three by three. A whole cube of possibilities!', 'A cube-shaped friend loves building new ideas!'],
    excited: ['Twenty-seven cheers! A whole cube full of adventures!'],
    curious: ['What can we discover on every side of my cube?'],
    surprised: ['Wow! A surprise around the corner of my cube!'],
    sleepy: ['This little cube could use a quiet rest.'],
    sad: ['A friend beside my cube can help me feel less alone.'],
  },
  28: {
    happy: ['Twenty-eight blocks and five windows for wonder!', 'My frame lets little glimpses of town shine through.', 'Twenty and eight make a bright magenta team!'],
    excited: ['Twenty-eight cheers! Peek through my playful frame!'],
    curious: ['What can we spot through the holes in my frame?'],
    surprised: ['Oh! A surprising view through my frame!'],
    sleepy: ['This frame of twenty-eight blocks is feeling sleepy.'],
    sad: ['A kind friend can share a quiet view through my frame.'],
  },
  29: {
    happy: ['Twenty-nine blocks, and lots of thoughtful ideas!', 'Nine gray blocks and twenty golden reasons to smile.', 'My gray blocks love a gentle moment to think.'],
    excited: ['Twenty-nine cheers! I have a bright new idea!'],
    curious: ['What can my nine gray blocks help us figure out?'],
    surprised: ['Oh! That surprised all nine of my gray blocks!'],
    sleepy: ['My gray blocks are ready for a quiet rest.'],
    sad: ['Gray blocks can have bright feelings again, in their own time.'],
  },
  30: {
    happy: ['Thirty cheers for a kind and colorful town!', 'My crown makes every friendly walk feel royal.', 'Three by ten, ready for a royal adventure!'],
    excited: ['Thirty royal cheers! Let’s celebrate together!'],
    curious: ['What can this curious crowned friend discover today?'],
    surprised: ['Oh my crown! A surprise for all thirty blocks!'],
    sleepy: ['Even a crown and thirty blocks need a cozy rest.'],
    sad: ['My crown can rest. A kind friend matters more today.'],
  },
  31: {
    happy: ['Thirty-one blocks, and a calendar full of possibilities!', 'My calendar has room for a kind idea every day.', 'Thirty-one cheers for a new day to explore!'],
    excited: ['Calendar ready! Let’s plan a wonderful adventure!'],
    curious: ['What new discovery will go on my calendar today?'],
    surprised: ['Oh! An unexpected treat for my calendar!'],
    sleepy: ['My calendar can wait. Today needs a little rest.'],
    sad: ['A quiet day belongs on my calendar, too.'],
  },
  32: {
    happy: ['Thirty-two blocks, ready to find a playful pattern!', 'Two orange blocks make my patterns shine.', 'A little pattern can lead to a big discovery!'],
    excited: ['Thirty-two cheers! Let’s make a brand new pattern!'],
    curious: ['Which pattern will my two orange blocks inspire?'],
    surprised: ['Oh! That pattern has a surprising little twist!'],
    sleepy: ['My pattern puzzles can wait until after a nap.'],
    sad: ['A simple, gentle pattern can help me feel calm.'],
  },
  33: {
    happy: ['Thirty-three blocks, cheering for our whole team!', 'My football badge reminds me to share the ball.', 'A sporting friend makes room for every teammate!'],
    excited: ['Thirty-three cheers! Our whole team gets a turn!'],
    curious: ['What friendly game could our team try today?'],
    surprised: ['Wow! A surprising pass from my football teammate!'],
    sleepy: ['Team time-out! This sporting friend needs a rest.'],
    sad: ['A tough game is easier with a kind teammate.'],
  },
  34: {
    happy: ['Thirty-four blocks, and a fresh idea to paint!', 'My green cap is ready for a colorful painting day.', 'A paint roller and a bright idea make me smile!'],
    excited: ['Paint roller ready! Let’s add a splash of color!'],
    curious: ['What new color could this curious painter mix?'],
    surprised: ['Oh! A paint splatter became a wonderful new idea!'],
    sleepy: ['This painter will put the roller down and rest.'],
    sad: ['I can paint a quiet feeling with gentle colors.'],
  },
  35: {
    happy: ['Thirty-five blocks, with a tune for every flower!', 'My five rainbow flowers inspire a cheerful song.', 'A little music makes my flowers feel extra bright!'],
    excited: ['Thirty-five cheers! Let’s sing a flower song!'],
    curious: ['What tune could match my colorful flowers?'],
    surprised: ['Oh! A surprising note in our flower song!'],
    sleepy: ['A soft song can help my flowers settle down.'],
    sad: ['A gentle tune and a flower can brighten a quiet day.'],
  },
  36: {
    happy: ['Thirty-six blocks, ready for a superhero adventure!', 'My bright mask reminds me to help a friend.', 'A superhero can make a difference with one kind act!'],
    excited: ['Thirty-six cheers! This superhero is ready to help!'],
    curious: ['How could this masked hero help our town today?'],
    surprised: ['Oh! Even a superhero can be surprised!'],
    sleepy: ['A superhero rest will help me feel ready again.'],
    sad: ['Even a masked hero can ask a friend for comfort.'],
  },
  37: {
    happy: ['Thirty-seven blocks, ready for a rainbow expedition!', 'My compass hat points toward a new adventure.', 'A curious explorer finds wonders along every path.'],
    excited: ['Compass ready! Thirty-seven cheers for exploring!'],
    curious: ['Which path will this rainbow explorer discover next?'],
    surprised: ['Oh! My compass led me to a lovely surprise!'],
    sleepy: ['This explorer can rest before the next adventure.'],
    sad: ['An explorer can pause and ask a friend for company.'],
  },
  38: {
    happy: ['Thirty-eight blocks, full of playful discoveries!', 'My pink blocks are ready for a zigzag adventure.', 'A playful zigzag can lead to a wonderful new idea!'],
    excited: ['Thirty-eight cheers! Let’s discover something playful!'],
    curious: ['Where will this little zigzag idea lead us?'],
    surprised: ['Oh! A surprising twist in our playful discovery!'],
    sleepy: ['My playful pink blocks could use a quiet rest.'],
    sad: ['My playful ideas can wait while a friend sits with me.'],
  },
  39: {
    happy: ['Thirty-nine blocks, and a thoughtful idea to share!', 'My gray blocks enjoy a good thinking puzzle.', 'A thoughtful pause can help a bright idea grow.'],
    excited: ['Thirty-nine cheers! I have a thoughtful new idea!'],
    curious: ['What can my nine gray blocks help us work out?'],
    surprised: ['Oh! That puzzle gave my gray blocks a surprise!'],
    sleepy: ['My thoughtful gray blocks need a little rest.'],
    sad: ['A thoughtful friend can help me share a quiet feeling.'],
  },
  40: {
    happy: ['Forty blocks, and four tens of friendly possibilities!', 'Four green tens are ready to explore together!', 'My checkered eyebrows lift for every friendly hello.'],
    excited: ['Forty cheers! Four tens are ready for adventure!'],
    curious: ['What can we count in four teams of ten?'],
    surprised: ['Oh! That lifted both of my checkered eyebrows!'],
    sleepy: ['Four green tens could use a cozy little rest.'],
    sad: ['Forty blocks can share a quiet moment with a friend.'],
  },
  41: {
    happy: ['Forty-one blocks, with one bright red spark of curiosity!', 'My red block is ready for a green-town adventure.', 'A curious spark makes every little discovery special!'],
    excited: ['Forty-one cheers! My red spark is ready to explore!'],
    curious: ['What will my little red spark help us discover?'],
    surprised: ['Oh! A surprising discovery for my curious spark!'],
    sleepy: ['My red spark can rest until our next adventure.'],
    sad: ['Even a curious spark can have a quiet day.'],
  },
  42: {
    happy: ['Forty-two blocks, ready for a multiplication adventure!', 'My blue spectacles help me look for number patterns.', 'A rainbow belt and a curious mind are ready to explore!'],
    excited: ['Forty-two cheers! Let’s explore a new number pattern!'],
    curious: ['What multiplication pattern can my spectacles spot?'],
    surprised: ['Oh! A surprising number pattern behind my spectacles!'],
    sleepy: ['My multiplication puzzles can wait for a little rest.'],
    sad: ['A tricky number pattern is easier with a patient friend.'],
  },
  43: {
    happy: ['Forty-three blocks, framing a lovely view of our town!', 'My open frame is a window for wonderful pictures.', 'Every little view can become a cheerful picture!'],
    excited: ['Forty-three cheers! Let’s frame a brand new picture!'],
    curious: ['What picture can we see through my green frame?'],
    surprised: ['Oh! A surprising little picture in my frame!'],
    sleepy: ['My picture-making ideas can wait for a quiet rest.'],
    sad: ['A peaceful picture can help me share a quiet feeling.'],
  },
  44: {
    happy: ['Forty-four blocks, cheering for every teammate!', 'My football badge reminds me to play kindly.', 'A happy team makes room for everyone!'],
    excited: ['Forty-four cheers! Pass the football to a friend!'],
    curious: ['What new teamwork trick could we try with our football?'],
    surprised: ['Wow! That teammate made a surprising football pass!'],
    sleepy: ['Team time-out! My football badge needs a little rest.'],
    sad: ['Even after a missed goal, my teammates are here for me.'],
  },
  45: {
    happy: ['Forty-five blocks, ready for a step-by-step rescue!', 'This staircase hero helps one kind step at a time.', 'My gray mask reminds me that small steps matter.'],
    excited: ['Forty-five cheers! This staircase hero is ready!'],
    curious: ['Which small step could help a friend today?'],
    surprised: ['Oh! A surprising view from this hero’s next step!'],
    sleepy: ['This staircase hero needs a gentle rest.'],
    sad: ['One small step is enough for this quiet hero today.'],
  },
  46: {
    happy: ['Forty-six blocks, with a flower for our friendly show!', 'My purple hat is ready for a cheerful performance.', 'A little flower brings a smile to every performance.'],
    excited: ['Forty-six cheers! My purple hat says it’s showtime!'],
    curious: ['What new expression could this performer try?'],
    surprised: ['Oh! A surprise flower for our friendly performance!'],
    sleepy: ['The performer and the purple hat can take a little rest.'],
    sad: ['A performer can share quiet feelings as well as smiles.'],
  },
  47: {
    happy: ['Forty-seven blocks, ready for a rainbow adventure!', 'My explorer headband is ready for a brand new path.', 'A rainbow of discoveries is waiting for this explorer!'],
    excited: ['Forty-seven cheers! Let’s explore beyond the next bend!'],
    curious: ['Where will this rainbow explorer’s next path lead?'],
    surprised: ['Oh! A colorful surprise on our rainbow adventure!'],
    sleepy: ['This rainbow explorer can pause for a peaceful rest.'],
    sad: ['An explorer can ask a friend to share a quiet moment.'],
  },
  48: {
    happy: ['Forty-eight blocks, and lots of rectangle patterns!', 'My purple spectacles love a good rectangle puzzle.', 'Pink blocks and playful patterns make me smile!'],
    excited: ['Forty-eight cheers! Another rectangle pattern to explore!'],
    curious: ['Which rectangle pattern will my spectacles spot next?'],
    surprised: ['Oh! A surprising new pattern for my rectangle puzzle!'],
    sleepy: ['My purple spectacles can rest beside our pattern book.'],
    sad: ['A gentle rectangle puzzle can help me feel calm.'],
  },
  49: {
    happy: ['Forty-nine blocks, with a thoughtful square idea!', 'My rainbow hair makes square adventures colorful.', 'A little square discovery can brighten my gray center.'],
    excited: ['Forty-nine cheers! A new square adventure awaits!'],
    curious: ['What thoughtful pattern could our square adventure reveal?'],
    surprised: ['Oh! A surprising square pattern for my rainbow hair!'],
    sleepy: ['This thoughtful square explorer needs a little rest.'],
    sad: ['A thoughtful square friend can sit quietly beside me.'],
  },
  50: {
    happy: ['Fifty blocks, ready for a sparkling showtime adventure!', 'My golden star shines for every friendly hello.', 'Five tens and a little showtime sparkle make me smile!'],
    excited: ['Fifty cheers! My golden star says it’s showtime!'],
    curious: ['What new showtime surprise could our five tens create?'],
    surprised: ['Oh! That surprise made my golden star sparkle!'],
    sleepy: ['This showtime star can take a soft, quiet rest.'],
    sad: ['My star can shine softly while a friend keeps me company.'],
  },
  51: {
    happy: ['Fifty-one blocks, and a sticker collection to share!', 'A triangle sticker makes a cheerful little keepsake.', 'Three teams of seventeen? Another pattern for my collection!'],
    excited: ['Fifty-one cheers! A new triangle for my sticker collection!'],
    curious: ['Which triangle sticker shall we add to our collection?'],
    surprised: ['Oh! A surprising new sticker for my collection!'],
    sleepy: ['My sticker collection can wait while I take a little rest.'],
    sad: ['Sharing a favorite sticker with a friend can help.'],
  },
  52: {
    happy: ['Fifty-two blocks, and a tip of my top hat to you!', 'My top hat is ready for a friendly performance.', 'Four teams of thirteen can put on a wonderful show!'],
    excited: ['Fifty-two cheers! Top hat ready, let the show begin!'],
    curious: ['What friendly surprise could fit beneath my top hat?'],
    surprised: ['Oh! A top-hat surprise for our whole audience!'],
    sleepy: ['This top-hat performer is ready for a quiet rest.'],
    sad: ['Even a top-hat performer can ask for a comforting friend.'],
  },
  53: {
    happy: ['Fifty-three blocks, with a sunny yellow hello!', 'My three yellow blocks brighten every adventure.', 'Fifty and three, come find a sunny spot with me!'],
    excited: ['Fifty-three cheers! My yellow blocks are ready to explore!'],
    curious: ['What sunny discovery will my yellow blocks make today?'],
    surprised: ['Oh! A sunny little surprise for my yellow blocks!'],
    sleepy: ['My sunny yellow blocks need a soft, quiet rest.'],
    sad: ['Even sunny yellow blocks have cloudy feelings sometimes.'],
  },
  54: {
    happy: ['Fifty-four blocks, ready for a friendly board game!', 'My bow tie is ready for another game together.', 'Nine by six makes a lovely board for our game!'],
    excited: ['Fifty-four cheers! Let’s take turns in a friendly game!'],
    curious: ['Which move could we try in our board game?'],
    surprised: ['Oh! An unexpected turn in our board game!'],
    sleepy: ['Our board game can wait for a little rest.'],
    sad: ['Win or lose, a board game is better with a kind friend.'],
  },
  55: {
    happy: ['Fifty-five blocks, and ten steps for our staircase squad!', 'My staircase mask is ready for a helpful adventure.', 'One little step at a time, our staircase reaches higher!'],
    excited: ['Fifty-five cheers! Ten staircase steps to the rescue!'],
    curious: ['How do ten growing staircase steps make fifty-five?'],
    surprised: ['Oh! A surprising view from my tenth staircase step!'],
    sleepy: ['This staircase hero can rest after one last gentle step.'],
    sad: ['A staircase hero can take one small step with a friend.'],
  },
  56: {
    happy: ['Fifty-six blocks, with helping hands for everyone!', 'My rainbow spikes brighten every helpful adventure.', 'A superhero mask and plenty of helping hands!'],
    excited: ['Fifty-six cheers! Helping hands to the rescue!'],
    curious: ['What can we build with all these helping hands?'],
    surprised: ['Oh! A surprise for every one of my helping hands!'],
    sleepy: ['All my helping hands need a gentle rest.'],
    sad: ['Even a superhero with helping hands can ask for help.'],
  },
  57: {
    happy: ['Fifty-seven blocks, with a bright rainbow crest!', 'A rainbow crest makes every hello more colorful.', 'Fifty and seven, ready for a rainbow adventure!'],
    excited: ['Fifty-seven cheers! My rainbow crest is ready to shine!'],
    curious: ['Which rainbow color will we discover next?'],
    surprised: ['Oh! My rainbow crest found a colorful surprise!'],
    sleepy: ['My rainbow crest can rest beneath a soft, cloudy sky.'],
    sad: ['My rainbow colors are still here on a cloudy day.'],
  },
  58: {
    happy: ['Fifty-eight blocks, with spectacles for spotting patterns!', 'My little tilted hat is ready for a puzzle walk.', 'Pink blocks and purple spectacles make a cheerful team!'],
    excited: ['Fifty-eight cheers! My spectacles spotted a new pattern!'],
    curious: ['What puzzle could my purple spectacles help us solve?'],
    surprised: ['Oh! My tilted hat almost tipped at that surprise!'],
    sleepy: ['My spectacles and tilted hat need a little rest.'],
    sad: ['My spectacles can help me find a kind friend nearby.'],
  },
  59: {
    happy: ['Fifty-nine blocks, with a magnet-shaped hello!', 'My red and blue magnet tips make a colorful pair.', 'A magnet adventure can bring curious friends together!'],
    excited: ['Fifty-nine cheers! Time for a magnet discovery!'],
    curious: ['What could we discover about magnets together?'],
    surprised: ['Oh! A surprising new magnet discovery!'],
    sleepy: ['This curious magnet explorer needs a quiet rest.'],
    sad: ['A kind friend can sit beside this quiet magnet explorer.'],
  },
  60: {
    happy: ['Sixty blocks, and six wonderful teams of ten!', 'Six tens make a splendid purple rectangle.', 'Sixty cheerful blocks are ready to welcome you!'],
    excited: ['Sixty cheers! Six teams of ten are ready for adventure!'],
    curious: ['How many rectangle patterns can our sixty blocks make?'],
    surprised: ['Oh! That surprised all sixty of my purple blocks!'],
    sleepy: ['Sixty sleepy blocks are ready for a cozy rest.'],
    sad: ['Even sixty blocks can enjoy a quiet moment with a friend.'],
  },
  61: {
    happy: ['Sixty-One here! Can you find my one red block?', 'I can make a diamond with a red heart!', 'Sixty-One loves a good game of I Spy.'],
    excited: ['Six tens and one red spark! Let’s go!'],
    curious: ['How many rows would you count across my diamond?'],
    surprised: ['Oh! My little red heart skipped a beat!'],
    sleepy: ['Sixty-One more seconds under the blanket, please.'],
    sad: ['My red heart could use a hug today.'],
  },
  62: {
    happy: ['I’m Sixty-Two! Let’s pick a day for a picnic.', 'My calendar has room for a play date!', 'Two months of thirty-one days make sixty-two days!'],
    excited: ['Mark the calendar! Today is adventure day!'],
    curious: ['Which two months make sixty-two days together?'],
    surprised: ['Oh! Is it already time to turn the calendar page?'],
    sleepy: ['Tomorrow can wait. This calendar is closing for the night.'],
    sad: ['Could we put a day with friends on my calendar?'],
  },
  63: {
    happy: ['Sixty-Three tips a silver hat to you!', 'Let’s draw a rainbow with my seven colors!', 'Nine groups of seven make sixty-three.'],
    excited: ['Hold on to my silver hat! Here we go!'],
    curious: ['Can we count to sixty-three in sevens?'],
    surprised: ['Oh! A rainbow popped out under my hat!'],
    sleepy: ['I’ll pull my silver hat down over my eyes.'],
    sad: ['Can we look for a rainbow after the rain?'],
  },
  64: {
    happy: ['I’m Sixty-Four. I can be a square or a cube!', 'Eight rows of eight make a perfect square!', 'Four layers of sixteen make my cube.'],
    excited: ['Sixty-Four! Let’s build a cube together!'],
    curious: ['Can a square number be a cube number too?'],
    surprised: ['Wow! A chessboard has sixty-four little squares!'],
    sleepy: ['I could curl up into a cozy cube.'],
    sad: ['Could you sit by my little green square?'],
  },
  65: {
    happy: ['Sixty-Five is ready for a climb!', 'I can build steps up to my tiny hat.', 'Thirteen high fives make sixty-five!'],
    excited: ['Up the steps we go, five at a time!'],
    curious: ['How many steps would it take to reach my hat?'],
    surprised: ['Whoops! My tiny hat almost blew away!'],
    sleepy: ['I’ll take a little rest on the steps.'],
    sad: ['Sixty-Five needs a friend to climb with today.'],
  },
  66: {
    happy: ['Sixty-Six to the rescue!', 'My superhero mask is ready for action!', 'Count by sixes to sixty-six with me!'],
    excited: ['Sixty-Six reporting for superhero duty!'],
    curious: ['Can eleven teams of six make sixty-six?'],
    surprised: ['Wow! I almost jumped right out of my mask!'],
    sleepy: ['Time to hang up my mask for the night.'],
    sad: ['Even a superhero can ask a friend for help.'],
  },
  67: {
    happy: ['Howdy! Sixty-Seven is riding into town.', 'A tip of my cowboy hat to you!', 'Seven rainbow colors and six tens. Giddyup!'],
    excited: ['Yeehaw! Let’s ride along the rainbow trail!'],
    curious: ['Where does the rainbow trail end?'],
    surprised: ['Well, tip my cowboy hat! What a surprise!'],
    sleepy: ['This cowboy is ready to camp under the stars.'],
    sad: ['Even a cowboy needs a pal on a long trail.'],
  },
  68: {
    happy: ['I’m Sixty-Eight! I love stitching patterns.', 'I can sew two rows of four pink stitches!', 'Four teams of seventeen make sixty-eight!'],
    excited: ['Pink thread ready! Let’s stitch a new pattern!'],
    curious: ['Can you make a pattern with eight pink blocks?'],
    surprised: ['Oh! My pink thread tied itself in a knot!'],
    sleepy: ['One last stitch before I snuggle under my quilt.'],
    sad: ['Will you help me mend a stitch in my quilt?'],
  },
  69: {
    happy: ['Sixty-Nine wears two bow ties. Twice as fancy!', 'A silver square and six purple tens!', 'One more than sixty-nine makes seventy.'],
    excited: ['Bow ties on! Let’s dance in groups of three!'],
    curious: ['Can three groups of twenty-three make sixty-nine?'],
    surprised: ['Oh! Did one of my bow ties come undone?'],
    sleepy: ['Two bow ties to untie before bed.'],
    sad: ['My bow ties are drooping. Will you sit with me?'],
  },
  70: {
    happy: ['Seventy here! Seven tens in rainbow colors.', 'Every color in my rainbow gets ten blocks!', 'Ten little rainbows of seven make seventy!'],
    excited: ['Seven tens! Let’s start a rainbow parade!'],
    curious: ['Can we count to seventy by tens and then by sevens?'],
    surprised: ['Oh! My whole rainbow just lit up!'],
    sleepy: ['I’m counting rainbow colors instead of sheep.'],
    sad: ['Can we share my rainbow on this cloudy day?'],
  },
  71: {
    happy: ['I’m Seventy-One! Spot my extra red block!', 'I’m one little hop past seventy!', 'My rainbow has room for one more red block.'],
    excited: ['Seven tens and one more! Go, Seventy-One!'],
    curious: ['Can you find the extra red block in my rainbow?'],
    surprised: ['Oh! My red block bounced right over the rainbow!'],
    sleepy: ['Just one more rainbow before I fall asleep.'],
    sad: ['My rainbow feels a little cloudy today.'],
  },
  72: {
    happy: ['Seventy-Two is ready for the ball!', 'My pink glasses are perfect for a party!', 'Eight teams of nine make seventy-two!'],
    excited: ['Glasses on! Time for a dance in pairs!'],
    curious: ['Can you count to seventy-two by eights?'],
    surprised: ['Oh! My glasses slipped down my nose!'],
    sleepy: ['I’ll put my glasses away for the night.'],
    sad: ['My glasses are all misty. I need a hug.'],
  },
  73: {
    happy: ['Seventy-Three loves to spread those wings!', 'I can make a rainbow butterfly!', 'Seven tens and three make seventy-three!'],
    excited: ['Wings wide! Let’s catch the breeze!'],
    curious: ['Do my butterfly wings match?'],
    surprised: ['Whoosh! Did my wings just flutter?'],
    sleepy: ['Time to fold my wings and rest.'],
    sad: ['My wings feel heavy today. Can we walk?'],
  },
  74: {
    happy: ['Seventy-Four is growing a little garden!', 'Four green blocks can make a little square.', 'Two rows of thirty-seven make seventy-four!'],
    excited: ['Four green sprouts! My garden is growing!'],
    curious: ['How many green blocks make a two by two square?'],
    surprised: ['Oh! A tiny green shoot just popped up!'],
    sleepy: ['Let’s tuck the garden in for the night.'],
    sad: ['Will you water the garden with me today?'],
  },
  75: {
    happy: ['Seventy-Five has a pie to share!', 'Three quarters of a hundred make seventy-five.', 'Let’s cut a pie into four equal slices!'],
    excited: ['Hooray! Time for a pie picnic!'],
    curious: ['One quarter of my pie is gone. How many quarters are left?'],
    surprised: ['Wow! Three lots of twenty-five make seventy-five!'],
    sleepy: ['I’m dreaming of a warm apple pie.'],
    sad: ['Would you share a slice of pie with me?'],
  },
  76: {
    happy: ['Seventy-Six is ready for a spin!', 'Let’s spin all the colors of the rainbow!', 'Four groups of nineteen make seventy-six!'],
    excited: ['Give me a spin! Watch my rainbow whirl!'],
    curious: ['What colors can you spot when I spin?'],
    surprised: ['Whoa! That spin made me dizzy!'],
    sleepy: ['Just one slow spin, then I’ll say goodnight.'],
    sad: ['Will you hold my hand while I try another spin?'],
  },
  77: {
    happy: ['Seventy-Seven here! Two sevens in my name!', 'Eleven groups of seven make seventy-seven!', 'Can you count my rainbow colors?'],
    excited: ['Seven tens and seven more! Double seven!'],
    curious: ['Which seven in my name stands for seven tens?'],
    surprised: ['Wow! I see sevens everywhere!'],
    sleepy: ['Seven little yawns, then seven more.'],
    sad: ['My rainbow could use a little sunshine.'],
  },
  78: {
    happy: ['Seventy-Eight loves climbing stairs!', 'I can build twelve rainbow steps!', 'Six rows of thirteen make seventy-eight.'],
    excited: ['Up the rainbow steps! Race you to the top!'],
    curious: ['How many blocks do I need for twelve steps?'],
    surprised: ['Oh! I missed a step!'],
    sleepy: ['I’ll sit on the bottom step for a little rest.'],
    sad: ['Those steps look high. Can we climb together?'],
  },
  79: {
    happy: ['Seventy-Nine is looking for treasure!', 'Seven tens and nine make seventy-nine!', 'I’ll bring my lamp on our treasure hunt.'],
    excited: ['Treasure hunters, follow my lamp!'],
    curious: ['Could there be treasure under that rock?'],
    surprised: ['Oh! My lamp caught a little golden sparkle!'],
    sleepy: ['Time to turn off my lamp and dream of gold.'],
    sad: ['I lost my treasure map. Will you help me look?'],
  },
  80: {
    happy: ['Eighty to the rescue!', 'My superhero power is changing shape!', 'A robot, a dinosaur, a spider. Always eighty blocks!'],
    excited: ['Cape ready! Eighty is on the way!'],
    curious: ['What superhero shape should I try next?'],
    surprised: ['Great pink capes! Did you see that?'],
    sleepy: ['My cape makes a cozy blanket.'],
    sad: ['Even a superhero needs a helping hand sometimes.'],
  },
  81: {
    happy: ['Eighty-One here! I can make a square!', 'Nine rows of nine make my square.', 'Can you spot the red block in my square?'],
    excited: ['Nine times nine! Let’s make a giant square!'],
    curious: ['Where will my red block go when I make a square?'],
    surprised: ['Oh! My square fits exactly, corner to corner!'],
    sleepy: ['Counting nine rows of nine makes me yawn.'],
    sad: ['Let’s sit together in the town square for a bit.'],
  },
  82: {
    happy: ['Eighty-Two loves a bow tie!', 'Two orange blocks make a tiny pair.', 'I can split into two equal groups of forty-one.'],
    excited: ['Two steps, a twirl, and a bow!'],
    curious: ['Could you fold my bow tie into two equal halves?'],
    surprised: ['Oh! Two orange blocks peeked out!'],
    sleepy: ['Time to untie my bow and put my feet up.'],
    sad: ['My bow came undone. Can we tie it together?'],
  },
  83: {
    happy: ['Eighty-Three welcomes you to the castle!', 'A crown for every friend!', 'I can make a crown with three golden tips.'],
    excited: ['Crown parade! Follow me to the castle!'],
    curious: ['Can you count the points on my crown?'],
    surprised: ['Goodness! A bird just landed on my crown!'],
    sleepy: ['I’ll set my crown beside my pillow.'],
    sad: ['Even with a crown, I can feel a little small.'],
  },
  84: {
    happy: ['Eighty-Four is looking for lucky leaves!', 'Four green blocks for a lucky clover.', 'Seven days a week for twelve weeks. That’s eighty-four days!'],
    excited: ['I found a clover with four leaves!'],
    curious: ['How many days are in twelve weeks?'],
    surprised: ['Oh! A fourth leaf on that clover!'],
    sleepy: ['A soft bed of clover sounds lovely.'],
    sad: ['Will you help me find my lucky clover?'],
  },
  85: {
    happy: ['Eighty-Five is watching for whales!', 'I count stars in fives.', 'Seventeen groups of five make eighty-five.'],
    excited: ['Splash! A whale just waved its tail!'],
    curious: ['Can you count my stars in fives?'],
    surprised: ['Oh! A whale spout as high as a house!'],
    sleepy: ['Five little stars to light my way home.'],
    sad: ['I wish I could hear a whale call back.'],
  },
  86: {
    happy: ['Eighty-Six is ready to play!', 'Pick a button and let’s play!', 'Six purple blocks make three pairs.'],
    excited: ['Ready, set, play! It’s your turn!'],
    curious: ['How many pairs can we make with six buttons?'],
    surprised: ['Oh! What did that purple button do?'],
    sleepy: ['Where’s the pause button? I need a nap.'],
    sad: ['I missed a turn. Can we play again?'],
  },
  87: {
    happy: ['Eighty-Seven paints with a rainbow!', 'Pick a paint color for my next picture.', 'I can paint a rainbow with seven colors.'],
    excited: ['Let’s paint a rainbow all the way across town!'],
    curious: ['What happens if we mix blue and yellow paint?'],
    surprised: ['Oops! A drop of paint on my nose!'],
    sleepy: ['Time to wash my paintbrush and rest.'],
    sad: ['My paint spilled. Could you help me clean up?'],
  },
  88: {
    happy: ['Eighty-Eight, the double eight!', 'Two eights side by side. The first stands for eighty!', 'I can make an octopus with eight arms.'],
    excited: ['Eight big waves from an octopus!'],
    curious: ['Which eight in my name stands for eight tens?'],
    surprised: ['An octopus just shook all my hands!'],
    sleepy: ['That sleepy octopus needs eight little blankets.'],
    sad: ['An eight-arm hug would help me feel better.'],
  },
  89: {
    happy: ['Eighty-Nine is catching snowflakes!', 'Nine gray blocks make a little square.', 'I’m just one step away from ninety.'],
    excited: ['Snowflakes! Let’s catch them as they fall!'],
    curious: ['Can you find a little square in my snowflake?'],
    surprised: ['Oh! A snowflake melted on my nose!'],
    sleepy: ['Soft snowflakes are drifting down. Yawn!'],
    sad: ['My snowflake melted. Let’s catch another.'],
  },
  90: {
    happy: ['Ninety keeps watch at the lighthouse!', 'Nine tens make ninety.', 'Ten more blocks and I’d be a hundred!'],
    excited: ['Lighthouse on! I can see a boat!'],
    curious: ['Can you count to ninety in tens?'],
    surprised: ['Oh! That boat flashed back at my lighthouse!'],
    sleepy: ['The lighthouse can shine while I rest.'],
    sad: ['The lighthouse is lonely. Will you stay a while?'],
  },
  91: {
    happy: ['Ninety-One tips a top hat to you!', 'Count thirteen steps with me!', 'Seven groups of thirteen make ninety-one.'],
    excited: ['Top hat on! Let’s hop up the steps!'],
    curious: ['How many blocks make a staircase with thirteen steps?'],
    surprised: ['Whoops! My top hat nearly blew away!'],
    sleepy: ['Thirteen steps to bed. One, two... yawn.'],
    sad: ['Will you sit on the steps with me?'],
  },
  92: {
    happy: ['Ninety-Two keeps a notebook of number tricks.', 'My pencil can draw a pair of wings.', 'I can split into two groups of forty-six!'],
    excited: ['Pencils ready! I’ve got a new idea!'],
    curious: ['What would you draw in my notebook?'],
    surprised: ['Oh! I drew two wings that match!'],
    sleepy: ['I’ll close my notebook and rest my eyes.'],
    sad: ['I broke my pencil. Can I borrow yours?'],
  },
  93: {
    happy: ['Ninety-Three gives you three cheers!', 'Three yellow blocks brighten my day.', 'I can make three groups of thirty-one.'],
    excited: ['Three cheers for our team! Hip, hip, hooray!'],
    curious: ['Can you spot my three yellow blocks?'],
    surprised: ['Oh! A splash of water on my red sash!'],
    sleepy: ['My mittens make such soft pillows.'],
    sad: ['I’ve lost a mitten. Will you help me look?'],
  },
  94: {
    happy: ['Ninety-Four grows flowers by the fort.', 'Four green blocks for a tiny garden!', 'Two groups of forty-seven make ninety-four.'],
    excited: ['Let’s plant flowers by every tower!'],
    curious: ['How many flowers would fit beside our fort?'],
    surprised: ['Look! A flower grew right between the stones!'],
    sleepy: ['My flowers have folded up for the night.'],
    sad: ['My flower looks droopy. Let’s get it some water.'],
  },
  95: {
    happy: ['Ninety-Five is off to the sea!', 'Five more blocks would make a hundred!', 'Five groups of nineteen make ninety-five.'],
    excited: ['Starfish hunt! Let’s look in the rock pools.'],
    curious: ['How many arms can you count on my starfish?'],
    surprised: ['Oh! A little starfish under that rock!'],
    sleepy: ['The sound of the sea is making me sleepy.'],
    sad: ['Could we sit by the sea for a while?'],
  },
  96: {
    happy: ['Ninety-Six is friends with the bees!', 'I can make six groups of sixteen.', 'Six sides make a hexagon. Just like a honeycomb cell!'],
    excited: ['Hooray! A honeycomb full of tiny rooms!'],
    curious: ['Can you count the sides of a honeycomb cell?'],
    surprised: ['Bzz! A bee just flew past my nose!'],
    sleepy: ['The bees are quiet. I might take a nap.'],
    sad: ['The bees flew home. Shall we walk together?'],
  },
  97: {
    happy: ['Ninety-Seven loves a breezy day!', 'I can fly a rainbow kite.', 'Seven colors for my rainbow!'],
    excited: ['Up, up, up goes my rainbow kite!'],
    curious: ['Which way will my kite fly today?'],
    surprised: ['My kite flew higher than the rooftops!'],
    sleepy: ['Time to roll up my kite string.'],
    sad: ['My kite is stuck. Can we untangle it?'],
  },
  98: {
    happy: ['Ninety-Eight is watching butterflies!', 'Eight pink spots for my butterfly!', 'Two groups of forty-nine make ninety-eight.'],
    excited: ['Let’s flutter like butterflies!'],
    curious: ['Can you find all eight pink spots?'],
    surprised: ['A butterfly landed on my eyebrow!'],
    sleepy: ['The butterflies have folded their wings. So will I.'],
    sad: ['I miss my butterfly friends. Will they come back?'],
  },
  99: {
    happy: ['Ninety-Nine! Just one more to a hundred!', 'One nine stands for nine tens. The other stands for nine.', 'Eleven groups of nine make ninety-nine.'],
    excited: ['Nine tens and nine more! That’s me!'],
    curious: ['Where would one more block go to make a hundred?'],
    surprised: ['Did you see that giant nine?'],
    sleepy: ['Nine little yawns, then off to bed.'],
    sad: ['I wish One were here. Together we’d make a hundred!'],
  },
  100: {
    happy: ['One Hundred! Let’s count by tens together.', 'Ten rows of ten make my big red square.', 'I can build a castle with a hundred blocks!'],
    excited: ['A hundred cheers! We made it to three digits!'],
    curious: ['How many tens fit in a hundred?'],
    surprised: ['A whole hundred blocks in one shape!'],
    sleepy: ['I’ll count back from a hundred. Yawn!'],
    sad: ['Even a hundred blocks need a friend sometimes.'],
  },
  101: {
    happy: ['One Hundred and One tips a graduation cap!', 'Read 101 backwards. It’s still 101!', 'One more than a hundred. That’s me!'],
    excited: ['Caps in the air! We counted past a hundred!'],
    curious: ['Can you find the zero between my two ones?'],
    surprised: ['Oh! My graduation cap nearly flew away!'],
    sleepy: ['I’ll pull my cap down over my eyes.'],
    sad: ['I wish I had a friend to count past a hundred with.'],
  },
  102: {
    happy: ['One Hundred and Two loves a good story.', 'I can make two pages of fifty-one blocks.', 'Two orange blocks mark my place in the story.'],
    excited: ['Turn the page! Here comes the best part!'],
    curious: ['What would you draw on my two pages?'],
    surprised: ['A secret page tucked inside the book!'],
    sleepy: ['Just one more bedtime story, please.'],
    sad: ['Will you read me a story to cheer me up?'],
  },
  103: {
    happy: ['One Hundred and Three has the microphone!', 'Three yellow blocks, three bright buttons!', 'I’ll count to three and you say hello.'],
    excited: ['Three cheers for our next speaker!'],
    curious: ['Who wants a turn with my microphone?'],
    surprised: ['Did my microphone just pick up an echo?'],
    sleepy: ['I can whisper into the microphone.'],
    sad: ['Sometimes I feel shy speaking into a microphone.'],
  },
  104: {
    happy: ['I’m One Hundred and Four. Watch my cape!', 'Four green blocks for my magic hat!', 'I can make four groups of twenty-six.'],
    excited: ['A wave of my cape and the trick begins!'],
    curious: ['Can you guess what’s inside my hat?'],
    surprised: ['My magic hat is full of carrots!'],
    sleepy: ['My cape makes a cozy blanket.'],
    sad: ['I’ll try my hat trick again tomorrow.'],
  },
  105: {
    happy: ['One Hundred and Five is ready to climb!', 'I can build fourteen steps.', 'Five blue blocks for the top of my stairs!'],
    excited: ['Race you to the top of my staircase!'],
    curious: ['How high is the last of my fourteen steps?'],
    surprised: ['I counted fifteen rainbow badges!'],
    sleepy: ['I’ll sit on the bottom step for a little rest.'],
    sad: ['One small step at a time. Will you come too?'],
  },
  106: {
    happy: ['One Hundred and Six is on the starting line!', 'My racing number is 106.', 'Two laps of fifty-three blocks make my race.'],
    excited: ['Ready, set, race!'],
    curious: ['How many laps shall we race today?'],
    surprised: ['A photo finish! Who won the race?'],
    sleepy: ['Time for a pit stop after that race.'],
    sad: ['I missed the starting whistle. Can we race again?'],
  },
  107: {
    happy: ['One Hundred and Seven shines like a rainbow!', 'Seven colors light up my day.', 'A hundred blocks and seven more make me!'],
    excited: ['Watch the rainbow flash from red to violet!'],
    curious: ['Which rainbow color would you pick?'],
    surprised: ['Two rainbows! That makes fourteen bands of color.'],
    sleepy: ['My rainbow is fading into the night.'],
    sad: ['I’m waiting for a rainbow after the rain.'],
  },
  108: {
    happy: ['One Hundred and Eight keeps time!', 'My sand timer counts down for you.', 'I can put my eight pink blocks in two groups of four.'],
    excited: ['Flip my timer! Let the countdown begin!'],
    curious: ['How much sand is left in my timer?'],
    surprised: ['Time’s up already?'],
    sleepy: ['I’ll count grains of sand until I fall asleep.'],
    sad: ['I wish we had more time together.'],
  },
  109: {
    happy: ['One Hundred and Nine gives you a big plus!', 'Nine gray blocks make a little square.', 'One more block and I’ll have eleven tens.'],
    excited: ['Let’s add nine more to a hundred!'],
    curious: ['What number comes just before eleven tens?'],
    surprised: ['Plus nine, and I’m one away from eleven tens!'],
    sleepy: ['I’ll count my nine gray blocks once more.'],
    sad: ['I could use a hug. Plus one more.'],
  },
  110: {
    happy: ['One Hundred and Ten is here, whiskers and all!', 'Eleven groups of kittens, ten in each!', 'A hundred plus ten makes me!'],
    excited: ['My boots are ready for a big adventure!'],
    curious: ['How many tens do I need to make a hundred and ten?'],
    surprised: ['By my whiskers! Was that a mouse?'],
    sleepy: ['Boots off. Time for a catnap.'],
    sad: ['My whiskers droop when I miss my friends.'],
  },
};

const CHARACTER_NUMBERS = new Set(CHARACTERS.map(character => character.number));
const MAX_NAME_LENGTH = Math.max(...CHARACTERS.map(character => character.name.length));
const characterNumber = number => {
  const value = typeof number === 'number' || typeof number === 'string' && number.trim() !== '' ? Number(number) : NaN;
  return Number.isInteger(value) && CHARACTER_NUMBERS.has(value) ? value : 1;
};

/** Validate and measure unit-cube positions, including genuine depth. */
function measureArrangement(number, definition) {
  if (number === 0 || !definition || !Array.isArray(definition.cells) || definition.cells.length !== number
    || (definition.number !== undefined && definition.number !== number)) return null;
  if (definition.cells.some(cell => !cell || typeof cell !== 'object')) return null;
  const cells = definition.cells.map(cell => ({ x: cell.x, y: cell.y, z: cell.z ?? 0 }));
  if (cells.some(cell => ![cell.x, cell.y, cell.z].every(Number.isSafeInteger))) return null;
  const coordinates = new Set(cells.map(cell => `${cell.x},${cell.y},${cell.z}`));
  if (coordinates.size !== number) return null;
  const minX = Math.min(...cells.map(cell => cell.x)), minY = Math.min(...cells.map(cell => cell.y));
  const minZ = Math.min(...cells.map(cell => cell.z));
  const width = Math.max(...cells.map(cell => cell.x)) - minX + 1;
  const height = Math.max(...cells.map(cell => cell.y)) - minY + 1;
  const depth = Math.max(...cells.map(cell => cell.z)) - minZ + 1;
  if (width > number || height > number || depth > number) return null;
  const has = (x, y, z = 0) => coordinates.has(`${x + minX},${y + minY},${z + minZ}`);
  // Connectivity is measured from face-adjacent occupied cubes, never inferred
  // from a form label or a bounding box (crazy shapes may have genuine depth).
  const reached = new Set([`${cells[0].x},${cells[0].y},${cells[0].z}`]), queue = [cells[0]];
  for (let index = 0; index < queue.length; index++) {
    const { x, y, z } = queue[index];
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const key = `${x + dx},${y + dy},${z + dz}`;
      if (coordinates.has(key) && !reached.has(key)) {
        reached.add(key); queue.push({ x: x + dx, y: y + dy, z: z + dz });
      }
    }
  }
  return { width, height, depth, cells, minX, minY, has, connected: reached.size === number };
}

const article = width => [8, 11, 18].includes(width) || (width >= 80 && width < 90) ? 'an' : 'a';

const SPECIAL_SHAPE_FACTS = new Map([
  ['73:spread-wings', 'Wings wide! I still have 70 + 3 = 73 blocks.'],
  ['80:robot', 'Robot power! Count the 10 blocks across my shoulders.'],
  ['80:dinosaur', 'Roar! My dinosaur jaws have 5 + 5 = 10 blocks.'],
  ['80:spider', 'Spider power! I have 4 + 4 = 8 legs.'],
  ['80:lightning', 'Zap! My lightning bolt is 14 blocks tall.'],
  ['80:shield', 'Shield up! My shield is 10 blocks wide.'],
  ['80:jet', 'Rescue jet! My wings stretch 11 blocks across.'],
  ['80:digits', 'I made an 8 and a 0 with 80 blocks!'],
  ['81:star', 'Twinkle! My star has 80 pink blocks and 1 red block.'],
  ['82:bow-tie', 'My bow tie has two equal halves. 41 + 41 = 82!'],
  ['83:crown', 'Count the 3 golden tips of my crown. 80 + 3 = 83!'],
  ['84:clover', 'Lucky me! My clover has 4 leaves and 4 green blocks.'],
  ['85:whale', 'Splash! My whale spouts 5 blue blocks. 80 + 5 = 85!'],
  ['86:gamepad', 'Can you find all 6 purple buttons on my controller?'],
  ['87:palette', 'I have 7 paint colors on my palette. 80 + 7 = 87!'],
  ['88:octopus', 'My octopus can wave 4 pairs of arms. 4 × 2 = 8!'],
  ['89:snowflake', 'My snowflake hides a 3 by 3 square. 3 × 3 = 9!'],
  ['90:lighthouse', 'My lighthouse has 9 groups of 10 blocks. 9 × 10 = 90!'],
  ['92:angel-wings', 'Each wing has 46 blocks. 46 + 46 = 92!'],
  ['93:trident', 'Count the 3 tips of my trident. 90 + 3 = 93!'],
  ['94:fort', 'My fort has 4 towers. 90 + 4 = 94!'],
  ['95:starfish', 'My starfish has 5 arms. 90 + 5 = 95!'],
  ['96:honeycomb', 'Count 6 openings in my honeycomb. 90 + 6 = 96!'],
  ['97:kite', 'My kite has 7 rainbow blocks. 90 + 7 = 97!'],
  ['98:butterfly-spots', 'My butterfly has 8 pink spots. 90 + 8 = 98!'],
  ['99:giant-nine', 'My giant 9 hides a 3 by 3 square. 3 × 3 = 9!'],
  ['100:hundred', 'A 1 and two zeros! I made 100 with 100 blocks.'],
  ['101:giant-101', 'Read my digits from either end. They spell 101 both ways!'],
  ['102:storybook', 'My book has 51 blocks on each page. 51 + 51 = 102!'],
  ['103:microphone', 'My microphone has 3 gold buttons. 100 + 3 = 103!'],
  ['104:magic-hat', 'Find 4 green blocks on my magic hat. 100 + 4 = 104!'],
  ['105:cyan-row', 'I topped a hundred square with 5 blue blocks. 100 + 5 = 105!'],
  ['106:racer', 'My race car has 100 blocks plus 6 purple ones. 100 + 6 = 106!'],
  ['107:rainbow-edge', 'Can you count the 7 colors down my side? 100 + 7 = 107!'],
  ['108:sand-timer', 'My timer has 2 columns of 4 pink blocks. 2 × 4 = 8!'],
  ['109:silver-plus', 'My plus sign has a silver square. 3 × 3 = 9!'],
  ['110:whiskers', 'My cat has 10 white blocks. 100 + 10 = 110!'],
  ['101:mortarboard', 'My cap has a flat square top. 8 × 8 = 64 red blocks!'],
  ['102:ballpark', 'My stadium fits a square field. 7 × 7 = 49 blocks!'],
  ['103:concert-stage', 'My stage floor is 8 blocks across and 5 deep. 8 × 5 = 40!'],
  ['104:magic-box', 'Look under my magic box. A square of 5 × 5 = 25 blocks!'],
  ['105:step-pyramid', 'My pyramid starts with a square. 7 × 7 = 49 blocks!'],
  ['106:podium', 'Three 3 by 3 squares hold up my podium. 3 × 9 = 27!'],
  ['107:rainbow-loop', 'My tunnel has two layers of 50 and a rainbow of 7!'],
  ['108:timepiece', 'My clock has 50 red blocks above and 50 below, plus 8 pink!'],
  ['109:space-cross', 'My plus sign has 6 arms of 6 around a cube of 64!'],
  ['110:piano', 'Can you count all 10 white keys on my grand piano?'],
]);

/** Measure the new body after a transformation. Labels and colors can change
 * independently of occupied cubes, so only the geometry can justify a claim. */
function describeShape(number, definition) {
  const shape = measureArrangement(number, definition);
  if (!shape?.connected) return [];
  const { width, height, depth, cells, minX, minY, has } = shape;
  if (depth === 1 && width * height === number) {
    const rectangle = `I am ${article(width)} ${width} by ${height} ${width === height ? 'square' : 'rectangle'}!`;
    if (width === 1 && height > 1) return [rectangle, `I stand ${height} blocks tall in one column!`];
    return [rectangle];
  }
  if (width > 1 && height > 1 && depth > 1 && width * height * depth === number) {
    const name = width === height && height === depth ? 'cube' : 'cuboid';
    return [`I am ${article(width)} ${width} by ${height} by ${depth} ${name}!`, `${width} × ${height} × ${depth} = ${number}.`];
  }

  const facts = [];
  // Use names only from the canonical plans. A custom body can borrow an ID
  // but its label and dimensions need not agree with the pictured design.
  const named = ['picture', 'sculpture', 'invention', 'funny'].includes(definition.family)
    && getCharacterArrangements(number).includes(definition);
  if (depth === 1) {
    const special = SPECIAL_SHAPE_FACTS.get(`${number}:${definition.formId}`);
    if (special) {
      // A borrowed label must not give an unrelated shape eight legs.
      const design = getCharacterArrangements(number).find(form => form.formId === definition.formId);
      // The new designs also count colored details, so match those cells
      // before describing a red point, green leaves or blue water.
      if (design && (definition === design || design.cells.every(({ x, y, color }) =>
        definition.cells.some(cell => cell.x === x + minX && cell.y === y + minY && cell.color === color)))) {
        facts.push(special);
      }
    }
    const columns = Array(width).fill(0);
    for (const cell of cells) columns[cell.x - minX]++;
    if (number === 99 && width === 10 && height === 10 && !has(9, 9)) {
      facts.push('One corner missing from my square! 100 - 1 = 99.');
    }
    const tens = Math.floor(number / 10), ones = number % 10;
    if (tens >= 8 && height === 10 && width === tens + 1 && columns.slice(0, tens).every(h => h === 10)) {
      facts.push(`I have ${tens} columns of 10 and ${ones} more. ${tens * 10} + ${ones} = ${number}!`);
    }
    if (tens === 9 && width * (height - 1) === 90 && cells.filter(c => c.y - minY < height - 1).length === 90) {
      facts.push(`I have 90 blocks with ${ones} on top. 90 + ${ones} = ${number}!`);
    }
    if (tens === 10 && width === 10 && height > 10 && cells.filter(c => c.y - minY < 10).length === 100) {
      const extra = ones === 1 ? '1 block' : `${ones} blocks`;
      facts.push(`My 10 by 10 square has ${extra} on top. 100 + ${ones} = ${number}!`);
    }
    if (columns.every((h, x) => h === columns[0] + x && Array.from({ length: h }, (_, y) => has(x, y)).every(Boolean))) {
      facts.push(`My ${width} steps have ${columns.join(width > 10 ? '+' : ' + ')} = ${number} blocks.`);
    }
    const middle = (width - 1) / 2;
    if (width === height && Number.isInteger(middle) && number === 1 + 2 * middle * (middle + 1)
      && cells.every(cell => Math.abs(cell.x - minX - middle) + Math.abs(cell.y - minY - middle) <= middle)) {
      facts.push(`My diamond has ${height} rows and ${width} blocks across the middle.`);
    }
    if (number === 28 && width === 3 && height === 11) {
      const holes = [];
      for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) {
        if (!has(x, y)) holes.push({ x, y });
      }
      // Each hole is a single empty cell surrounded by the frame's blocks.
      if (holes.length === 5 && holes.every(({ x, y }) => x > 0 && x < width - 1 && y > 0 && y < height - 1
        && has(x - 1, y) && has(x + 1, y) && has(x, y - 1) && has(x, y + 1))) {
        facts.push(`My ${width} by ${height} frame has ${holes.length} holes.`, `${width * height} - ${holes.length} = ${number}.`);
      }
    }
    if (!facts.length && named) {
      facts.push(`${definition.label}! Count ${width} columns and ${height} rows.`);
    }
    if (!facts.length) {
      const base = cells.filter(cell => cell.y === minY).length;
      facts.push(`I have ${height} rows. My bottom row has ${base} ${base === 1 ? 'block' : 'blocks'}.`);
    }
  } else {
    if (named) {
      const special = SPECIAL_SHAPE_FACTS.get(`${number}:${definition.formId}`);
      if (special) facts.push(special);
      const front = Math.max(...cells.map(cell => cell.z));
      const count = cells.filter(cell => cell.z === front).length;
      if (depth === 5 && number === 100 + count &&
          [1, 2, 3, 4].every(i => cells.filter(cell => cell.z === front - i).length === 25)) {
        facts.push(`${definition.label}! Four layers of 25, then ${count} more. 100 + ${count} = ${number}!`);
      }
      facts.push(`${definition.label}! The front layer has ${count} ${count === 1 ? 'block' : 'blocks'}.`);
    }
    facts.push(`I have ${depth} layers from front to back.`);
  }
  facts.push(`My ${number} blocks form one connected shape.`);
  return facts;
}

/** Derive short facts from arithmetic and the CURRENT unit-cube layout. */
function buildMathFacts(number, definition) {
  const facts = new Set([`I have ${number} ${number === 0 ? 'blocks' : number === 1 ? 'block' : 'equal blocks'}.`]);
  if (number === 0) {
    facts.add('0 + 0 = 0.');
    facts.add('0 - 0 = 0.');
    // Zero has no occupied cubes or positive-sized factor rectangles. Its
    // identities can have a nonzero result, and every divisor must be nonzero.
    for (const value of [2, 5]) {
      facts.add(`${value} + 0 = ${value}.`);
      facts.add(`0 + ${value} = ${value}.`);
      facts.add(`${value} - 0 = ${value}.`);
      facts.add(`${value} - ${value} = 0.`);
      facts.add(`${value} × 0 = 0.`);
      facts.add(`0 × ${value} = 0.`);
      facts.add(`0 divided by ${value} is 0.`);
    }
    facts.add('0 is even: 0 pairs of blocks.');
    facts.add('0 is neither prime nor composite.');
    facts.add('0 is a square number: 0 × 0 = 0.');
    facts.add('0 is a cube number: 0 × 0 × 0 = 0.');
    return Object.freeze([...facts]);
  }
  const add = (a, b) => facts.add(`${a} + ${b} = ${number}.`);
  add(Math.floor(number / 2), Math.ceil(number / 2));
  if (number >= 10) add(10, number - 10);
  if (number > 20) add(20, number - 20);
  if (number > 30) add(30, number - 30);
  if (number >= 10) {
    const tens = Math.floor(number / 10), ones = number % 10;
    add(tens * 10, ones);
    facts.add(`${number} is ${tens} ${tens === 1 ? 'ten' : 'tens'} and ${ones} ${ones === 1 ? 'one' : 'ones'}.`);
    if (number >= 100) {
      const hundreds = Math.floor(number / 100), tensDigit = tens % 10;
      facts.add(`${number} is ${hundreds} hundred, ${tensDigit} ${tensDigit === 1 ? 'ten' : 'tens'} and ${ones} ${ones === 1 ? 'one' : 'ones'}.`);
    }
  }
  if (number > 1) add(number - 1, 1);
  if (number > 1 && Number.isInteger(Math.sqrt(number))) add(number - Math.sqrt(number), Math.sqrt(number));
  // Every nonnegative split can be chosen, including both operand orders.
  // This makes a number such as Thirty more than its familiar ten-plus-twenty.
  for (let a = 0; a <= number; a++) add(a, number - a);
  facts.add(`${number + 1} - 1 = ${number}.`);
  facts.add(`${number * 2} divided by 2 is ${number}.`);
  for (let part = 1; part <= 10; part++) {
    facts.add(`${number + part} - ${part} = ${number}.`);
    facts.add(`${number * part} divided by ${part} is ${number}.`);
  }
  facts.add(number % 2 === 0
    ? `${number} is even: ${number / 2} pairs of blocks.`
    : `${number} is odd: ${Math.floor(number / 2)} pairs and 1 left over.`);

  const factors = [];
  for (let a = 1; a * a <= number; a++) {
    if (number % a === 0) factors.push([a, number / a]);
  }
  for (const fact of describeShape(number, definition)) facts.add(fact);
  for (const [a, b] of factors) {
    facts.add(`${a} × ${b} = ${number}.`);
    facts.add(`I can arrange into ${article(a)} ${a} by ${b} ${a === b ? 'square' : 'rectangle'}!`);
  }
  if (number === 1) facts.add('1 is neither prime nor composite.');
  else if (factors.length === 1) facts.add(`${number} is prime: its only factors are 1 and ${number}.`);
  else {
    const [a, b] = factors[1];
    facts.add(`${number} is composite: ${a} × ${b} = ${number}.`);
  }
  const root = Math.sqrt(number);
  if (Number.isInteger(root)) facts.add(`${number} is a square number: ${root} × ${root} = ${number}.`);
  const cubeRoot = Math.round(Math.cbrt(number));
  if (cubeRoot ** 3 === number) facts.add(`${number} is a cube number: ${cubeRoot} × ${cubeRoot} × ${cubeRoot} = ${number}.`);

  return Object.freeze([...facts]);
}

// Reuse expensive connectivity checks only for immutable game shapes. Fresh
// random shapes can still be collected as soon as their character changes.
const arrangementFacts = new WeakMap();
const MATH_FACTS = new Map(CHARACTERS.map(character => [character.number, buildMathFacts(character.number, character)]));

/**
 * Read-only facts for the original shape by default. Pass the current character
 * definition as arrangement after transforming. Malformed arrangements retain
 * numeric facts but omit current-shape claims; invalid numbers use One.
 */
export function getMathFacts(number, arrangement) {
  const normalized = characterNumber(number);
  if (arrangement === undefined) return MATH_FACTS.get(normalized);
  if (arrangement?.number !== normalized) return buildMathFacts(normalized, arrangement);
  const cached = arrangementFacts.get(arrangement);
  if (cached) return cached;
  const facts = buildMathFacts(normalized, arrangement);
  if (Object.isFrozen(arrangement) && Array.isArray(arrangement.cells)
    && Object.isFrozen(arrangement.cells) && arrangement.cells.every(Object.isFrozen)) {
    arrangementFacts.set(arrangement, facts);
  }
  return facts;
}

const PLACES = {
  'magic-land': {
    happy: ['Welcome to Magic Land! Coordinates tell us where we are.', 'Walk east on the grid to make X grow.'],
    excited: ['Up we go! The higher we climb, the bigger Z gets!', 'Let’s head north and watch Y grow!'],
    curious: ['Can you move east and keep Y the same?', 'Which coordinate changes when you climb?'],
    surprised: ['Look! X gets smaller when we head west!', 'Heading south makes Y smaller!'],
    sleepy: ['Let’s rest on the grid and read our coordinates.', 'One slow step north makes Y a little bigger.'],
    sad: ['Lost on the grid? Let’s read our coordinates together.', 'The grid can help us find our way back.'],
  },
  library: {
    happy: ['The library is full of stories to share.', 'Every book is a little adventure!', 'Let’s pick a book and read together.'],
    excited: ['So many books! I can’t wait to choose one!', 'A new story! My inside voice says hooray!'],
    curious: ['What will we discover in this library book?', 'I wonder what is on the next page.'],
    surprised: ['Oh! This story has a surprising ending!', 'Wow! There are so many books here!'],
    sleepy: ['A cozy library story sounds lovely.', 'One gentle bedtime story, please.'],
    sad: ['A comforting story might help me feel better.', 'We can share a quiet book and a kind moment.'],
  },
  'town-square': {
    happy: ['The town square is better with friends!', 'Let’s meet by the fountain and say hello.', 'So many friendly faces in our town square!'],
    excited: ['Hooray! Let’s have a town square parade!', 'Friends, fountains, and fun! I love this square!'],
    curious: ['Who will we meet in the town square today?', 'How many friends can fit around the fountain?'],
    surprised: ['Oh! Look who is in the town square!', 'Wow! The fountain sparkles in the sunlight!'],
    sleepy: ['A quiet bench by the fountain looks cozy.', 'I’ll rest and listen to the gentle fountain.'],
    sad: ['I could use a friend beside me in the square.', 'A quiet moment by the fountain might help.'],
  },
  pond: {
    happy: ['Hello, little ducks! What a lovely pond.', 'The pond is full of happy little ripples.', 'Quack, quack! The ducks are saying hello.'],
    excited: ['Look! A whole parade of waddling ducks!', 'Quack, quack, hooray! Pond adventures!'],
    curious: ['How do ducks make such tiny ripples?', 'I wonder how many ducks live at this pond.'],
    surprised: ['Oh! That duck made a big splash!', 'Wow! A little duck popped up beside us!'],
    sleepy: ['The gentle pond ripples make me sleepy.', 'Even the ducks look ready for a little rest.'],
    sad: ['Watching the gentle ducks helps me feel calm.', 'I’ll take a quiet breath beside the pond.'],
  },
  garden: {
    happy: ['Hello, flowers! You make our town so colorful.', 'Our garden grows a little joy every day.', 'Flowers and friends make a lovely garden.'],
    excited: ['So many flowers! A garden full of color!', 'Look at all those bright, beautiful blossoms!'],
    curious: ['How do these tiny seeds grow into flowers?', 'How many different flowers can we find?'],
    surprised: ['Oh! A new flower has opened!', 'Wow! That blossom is as bright as sunshine!'],
    sleepy: ['The flowers look ready for a gentle doze.', 'A quiet garden rest sounds just right.'],
    sad: ['A gentle moment with the flowers might help.', 'Growing takes time. Feeling better can, too.'],
  },
  park: {
    happy: ['A big green park for little adventures!', 'Trees, paths, and friends. I love our park!'],
    excited: ['Hooray! A whole park to explore together!', 'Let’s count the trees on our park adventure!'],
    curious: ['How many shades of green can we find in the park?', 'I wonder which park path we should explore.'],
    surprised: ['Oh! That tree is taller than all my blocks!', 'Wow! Our park has so many little paths!'],
    sleepy: ['A shady park bench looks wonderfully cozy.', 'The park trees are whispering a sleepy song.'],
    sad: ['A gentle walk in the park might help today.', 'I can share a quiet park bench with a friend.'],
  },
  football: {
    happy: ['Pass the football! Everyone gets a turn.', 'Playing together is the best part of football!'],
    excited: ['Goal! Hooray for our whole team!', 'A friendly football match! Let’s get kicking!'],
    curious: ['Which way will the football roll next?', 'How many passes can we make before a goal?'],
    surprised: ['Oh! What a surprising bounce from that ball!', 'Wow! That ball rolled right into the goal!'],
    sleepy: ['Half-time! The football can rest for a moment.', 'A little rest, then another friendly game of football.'],
    sad: ['Missed a goal? We can help each other try again.', 'Our football team has room for every feeling.'],
  },
  hill: {
    happy: ['One little hill, so many wonderful views!', 'Every step up this hill is an adventure.'],
    excited: ['Up the hill we go! Look at that lovely view!', 'Hooray! A whole town to spot from the hill!'],
    curious: ['What can we see from the top of this hill?', 'How many steps will take us up this hill?'],
    surprised: ['Wow! The view from this hill goes on and on!', 'Oh! Our town looks tiny from up this hill!'],
    sleepy: ['That hill climb calls for a little rest.', 'A quiet moment with this hilltop view sounds nice.'],
    sad: ['One small step up the hill is enough today.', 'A friend and a gentle hilltop breeze might help.'],
  },
  river: {
    happy: ['Hello, river! Your ripples look like little smiles.', 'The river has a lovely, gentle song.'],
    excited: ['Look at those sparkly river ripples!', 'A river adventure! Let’s explore the bank together.'],
    curious: ['Where do all these river ripples go?', 'How many sparkles can we spot on the river?'],
    surprised: ['Oh! That river sparkle looks like a tiny star!', 'Wow! The river winds all the way around that bend!'],
    sleepy: ['The gentle river sounds make me feel cozy.', 'I’ll rest by the river and listen to its song.'],
    sad: ['A quiet moment beside the river might help.', 'I can take a gentle breath and watch the river flow.'],
  },
  beach: {
    happy: ['Hello, sea! Let’s count the waves from the beach.', 'Warm sand and sea breezes make a lovely adventure.'],
    excited: ['Hooray! A whole beach of sandy possibilities!', 'Wave hello to the waves! We made it to the sea!'],
    curious: ['How many waves can we count along the shore?', 'I wonder where the river meets the sea.'],
    surprised: ['Wow! The sea stretches so far beyond the beach!', 'Oh! That wave made a sparkly line along the shore!'],
    sleepy: ['The gentle waves sound like a sleepy sea song.', 'A quiet rest on the beach sounds lovely.'],
    sad: ['A calm moment by the sea might help me feel better.', 'I can take a gentle breath and listen to the waves.'],
  },
  mountains: {
    happy: ['One paved mountain trail leads up to a high viewing deck.', 'A mountain view makes our adventure feel grand.'],
    excited: ['Wow! So many mighty mountain peaks to count!', 'Hooray! Let’s explore the paved mountain trail!'],
    curious: ['Which mountain trail leads to our summit deck?', 'Why do faraway mountains look so small?'],
    surprised: ['Oh! That mountain is taller than all of us together!', 'Wow! Another mountain peak peeking into the sky!'],
    sleepy: ['A quiet mountain view is wonderfully peaceful.', 'The clouds above those mountains look sleepy.'],
    sad: ['A calm mountain view gives me space to breathe.', 'A friend beside me makes the mountains feel welcoming.'],
  },
  'mountain-trail': {
    happy: ['Step by step, this paved trail takes us up the mountain!', 'A winding mountain path is a lovely adventure.'],
    excited: ['Up we go! Let’s follow the mountain trail together!', 'Hooray! Another bend in our paved mountain path!'],
    curious: ['Where does the next bend in this mountain trail lead?', 'How many turns will take us to the summit deck?'],
    surprised: ['Oh! The view changes at every turn of this trail!', 'Wow! This paved trail climbs higher than I expected!'],
    sleepy: ['Slow steps on the mountain trail. I could use a rest.', 'A quiet pause beside the paved path sounds lovely.'],
    sad: ['One small step along the mountain trail is enough today.', 'A friend beside me makes this mountain path feel easier.'],
  },
  summit: {
    happy: ['From the summit, our river winds all the way to the sea!', 'We made it to the high deck. What a wonderful view!'],
    excited: ['Hooray! We reached the mountain summit together!', 'Look at that view! Our summit adventure was worth the climb!'],
    curious: ['How many rooftops can we count from the summit deck?', 'Can you follow the river from this high viewing deck?'],
    surprised: ['Wow! The whole town looks tiny from this summit!', 'Oh! I can see so far from this high viewing deck!'],
    sleepy: ['A peaceful summit view is a lovely reward for our climb.', 'Time for a little rest on the high viewing deck.'],
    sad: ['A quiet summit moment with a friend might help me feel better.', 'It is okay to rest on the deck and enjoy the view slowly.'],
  },
  lookout: {
    happy: ['From this lookout, we can see the town and the sea!', 'What a lovely view of the sea beyond our town.'],
    excited: ['We made it! Look at that sparkling sea view!', 'Hooray! The lookout shows a whole world to explore!'],
    curious: ['Can you spot where the river reaches the sea?', 'How many rooftops can we count from this lookout?'],
    surprised: ['Wow! The sea looks enormous from up here!', 'Oh! Our town looks like a tiny toy from this lookout!'],
    sleepy: ['A quiet sea view is a lovely reward for our climb.', 'I’ll rest at the lookout and enjoy the gentle sea breeze.'],
    sad: ['A kind friend and this peaceful sea view might help.', 'It is okay to rest and take in the lookout view.'],
  },
};

const MOOD_LINES = {
  happy: ['What a lovely day to be together!', 'There is so much to enjoy in our town.'],
  excited: ['Hooray! I’m ready for another adventure!', 'I feel like doing a happy little hop!'],
  curious: ['I wonder what we will discover next.', 'Let’s look closely. What can we notice?'],
  surprised: ['Oh! I wasn’t expecting that!', 'Well, that was a lovely little surprise!'],
  sleepy: ['Yaaawn. A little rest would feel nice.', 'Slow steps today. I’m feeling cozy.'],
  sad: ['I feel a little sad. A kind friend helps.', 'It is okay to have a quiet moment.'],
};

const MOVING_LINES = {
  happy: 'Step by step, there is so much to see!',
  excited: 'Here we go! Adventure is just around the corner!',
  curious: 'I wonder where this little road will lead.',
  surprised: 'Oh! I nearly walked past that!',
  sleepy: 'Slow, sleepy steps. Let’s find a cozy spot.',
  sad: 'A gentle walk might help me feel a little better.',
};

const FRIEND_LINES = {
  happy: name => `Hello, ${name}! Lovely to see you.`,
  excited: name => `${name}! Hooray, a friend to explore with!`,
  curious: name => `${name}, what shall we discover together?`,
  surprised: name => `Oh! Hello, ${name}! You surprised me.`,
  sleepy: name => `${name}, let’s find a quiet spot to rest.`,
  sad: name => `${name}, could you keep me company for a moment?`,
};

/**
 * Return one brief remark with a matching facial emotion. An explicit valid
 * emotion always wins, including at landmarks. Unknown characters use One's
 * personality. A caller-owned lastText prevents immediate repetition without
 * sharing mutable state between characters; random is injectable for tests.
 * math:true guarantees an arithmetic/shape fact and adds kind:'math', while
 * retaining the requested emotion even when a place or walking context exists.
 * Add shape:true immediately after transforming to describe the new layout.
 * With a valid, different nearbyNumber, the fact uses both friends' numbers.
 * The caller must check actual proximity and decide when to offer that context.
 */
export function chooseRemark(number, context = {}, random = Math.random) {
  const mood = EMOTIONS.some(item => item.id === context.emotion) ? context.emotion : 'happy';
  const personality = PERSONAL[characterNumber(number)] || PERSONAL[1];
  const place = PLACES[context.place];
  const conversation = context.math === true ? getMathConversationFacts(number, context.nearbyNumber) : [];
  if (context.math === true && context.shape === true && !conversation.length) {
    const normalized = characterNumber(number);
    const definition = context.arrangement === undefined ? CHARACTERS.find(friend => friend.number === normalized) : context.arrangement;
    const detail = describeShape(normalized, definition).find(text => text !== context.lastText);
    if (detail) return { text: detail, emotion: mood, kind: 'math' };
  }
  const candidates = context.math === true ? (conversation.length ? conversation : getMathFacts(number, context.arrangement)) : place
    ? place[mood]
    : [...personality[mood], ...(mood === 'happy' ? [] : MOOD_LINES[mood])];

  if (!place && context.math !== true) {
    if (context.moving) candidates.push(MOVING_LINES[mood]);
    if (typeof context.nearbyName === 'string' && context.nearbyName.trim()) {
      candidates.push(FRIEND_LINES[mood](context.nearbyName.trim().slice(0, MAX_NAME_LENGTH)));
    }
  }

  // A three-digit friend's fact list contains over a hundred distinct lines.
  // Skip the previous line by index without copying the whole list.
  const skip = candidates.length > 1 && context.lastText ? candidates.indexOf(context.lastText) : -1;
  const count = candidates.length - (skip >= 0 ? 1 : 0);
  const sample = Number(random());
  const unit = Number.isFinite(sample) ? Math.max(0, Math.min(sample, 1)) : 0;
  const index = Math.min(count - 1, Math.floor(unit * count));
  const text = candidates[skip >= 0 && index >= skip ? index + 1 : index];
  return { text, emotion: mood, ...(context.math === true ? { kind: 'math' } : {}) };
}
