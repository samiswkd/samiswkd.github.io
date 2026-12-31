function studyText(korean, english) {
  return document.documentElement.lang === 'en' ? english : korean;
}

for (const link of document.querySelectorAll('.study-language a')) {
  link.addEventListener('click', () => { link.hash = location.hash; });
}
