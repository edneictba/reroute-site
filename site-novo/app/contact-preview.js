(() => {
 const updateContactCopy = () => {
  const form = document.getElementById('waitlistForm');
  form.querySelector('.waitlist-benefits h3').textContent='Receba o link para download';
  form.querySelector('.waitlist-benefits p').textContent='Cadastro gratuito.';
  form.querySelector('.waitlist-benefits ul').hidden=true;
  const name=form.querySelector('#nome');
  name.placeholder='Seu nome';
  form.querySelector('label[for="nome"]').textContent='Seu nome';
  form.querySelector('.form-phone-note').textContent='Seu WhatsApp será usado para contato sobre o REROUTE.';
  form.querySelector('.form-privacy-copy').textContent='Usaremos os dados informados para enviar o link do aplicativo e comunicações do REROUTE. Ao enviar, você concorda com nossa';
  form.querySelector('button[type="submit"]').textContent='Quero baixar o REROUTE';
 };
 updateContactCopy();
 window.addEventListener('reroute:languagechange',updateContactCopy);
})();
