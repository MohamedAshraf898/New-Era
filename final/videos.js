// Vimeo ids. Leave a value empty and the page shows a still image with no play button.
// For an unlisted video write "id/hash", exactly as in its link: vimeo.com/123456789/abc123def0
window.OG_VIDEOS = {
  welcome: { a: '', b: '' }, // a: motion with voice-over · b: Omar on camera. With both filled, each visitor sees one of them
  posters: { a: '', b: '' }, // still images, for example 'work/img/intro-a.webp' (1280x720)
  work: {
    // one 15-second recap per client
    'rc-mazzah': '1257808256', 'rc-maz': '1257808436', 'rc-ch': '1257808252', 'rc-bay': '1257808243', 'rc-dg': '1257808245', 'rc-dhad': '1257808246', 'rc-najd': '1257808244', 'rc-jukhat': '1257808262', 'rc-ams': '1257808260', 'rc-joker': '1257808255', 'rc-shk': '1257808257',
    'maz-1': '1257674008', 'maz-2': '', 'maz-3': '1257827201', 'maz-5': '1257827713', 'najd-1': '1257826819', 'najd-2': '1257827267', 'mazzah-v': '1257827261', 'mazzah-v2': '', 'mazzah-v3': '', 'zaya-v': '1257828640',
    'pochinki-1': '1257827786', 'jukhat-2': '', 'papparoti-v': '1257827252', 'basr-v': '1257826652', 'dg-v': '', 'ch-owner': '1257827780', 'ch-pillows': '', 'wahda-1': '', 'bride-v': '', 'ams-v': '',
  },
};
window.OG_VIMEO = (v) => { const [id, h] = v.split('/'); return `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1&title=0&byline=0&portrait=0&playsinline=1${h ? `&h=${h}` : ''}`; };
