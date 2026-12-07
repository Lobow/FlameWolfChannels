/*
 * UI strings. pt-BR is the reference dictionary: its keys define
 * TranslationKey, and every other language must provide exactly the same keys
 * (the compiler enforces it). Placeholders use {name}.
 */

const ptBR = {
  // common
  'common.cancel': 'Cancelar',
  'common.save': 'Salvar',
  'common.close': 'Fechar',
  'common.confirm': 'Confirmar',
  'common.remove': 'Remover',
  'common.add': 'Adicionar',
  'common.name': 'Nome',
  'common.color': 'Cor',
  'common.urlHttps': 'URL (https)',

  // errors
  'error.generic': 'Algo deu errado.',
  'error.invalidField': 'Campo inválido ({field}): {message}',
  'error.conflictEmail': 'Já existe uma conta com esse e-mail.',
  'error.notFound': 'Item não encontrado.',

  // accounts rail
  'rail.accounts': 'Contas',
  'rail.addAccount': 'Adicionar conta',
  'rail.dnd': 'Não perturbe',
  'rail.dndOn': 'Não perturbe: ativado',
  'rail.settings': 'Configurações',
  'rail.reportIssue': 'Reportar problema',
  'rail.sponsor': 'Apoiar o projeto',
  'rail.accountDisabled': '{name} (desativada)',

  // account dialog
  'account.new': 'Nova conta',
  'account.edit': 'Editar conta',
  'account.hint': 'Cada conta tem uma sessão de navegador própria: você pode entrar em uma conta Google diferente em cada uma.',
  'account.photo': 'Foto (opcional)',
  'account.photoUpload': 'Enviar imagem',
  'account.photoChange': 'Trocar imagem',
  'account.namePlaceholder': 'Ex.: Pessoal, Trabalho',
  'account.email': 'E-mail (opcional)',
  'account.emailPlaceholder': 'voce@gmail.com',
  'account.colorOption': 'Cor {color}',
  'account.delete': 'Excluir conta',
  'account.deleteMessage':
    'A conta "{name}", seus web apps e todos os dados de login (cookies e armazenamento) serão apagados. Esta ação não pode ser desfeita.',
  'account.deleteConfirm': 'Excluir',
  'account.created': 'Conta "{name}" criada.',
  'account.removed': 'Conta removida e sessão apagada.',
  'account.options': 'Opções da conta',
  'account.sound': 'Som',
  'account.soundHelp': 'Reproduz o áudio dos web apps desta conta.',
  'account.notifications': 'Notificações',
  'account.notificationsHelp': 'Mostra notificações e contadores de não lidas desta conta.',
  'account.enabled': 'Conta ativa',
  'account.enabledHelp': 'Desativada, a conta continua na lista, mas seus web apps não são carregados.',
  'account.editDetails': 'Editar conta…',
  'account.disabledTitle': 'Conta desativada',
  'account.disabledText': 'Os web apps de "{name}" estão parados. Ative a conta para voltar a usá-los.',
  'account.enable': 'Ativar conta',

  // account picture
  'avatar.badType': 'Escolha uma imagem PNG, JPG, WEBP, GIF ou BMP.',
  'avatar.tooBig': 'A imagem deve ter no máximo 10 MB.',
  'avatar.unreadable': 'Não foi possível ler esta imagem.',
  'avatar.processFailed': 'Não foi possível processar a imagem.',

  // web apps sidebar
  'sidebar.addApp': 'Adicionar web app',
  'sidebar.addAppShort': 'Adicionar app',
  'sidebar.edit': 'Editar',
  'sidebar.mute': 'Silenciar',
  'sidebar.unmute': 'Ativar som',
  'sidebar.notifyOn': 'Ativar notificações',
  'sidebar.notifyOff': 'Desativar notificações',
  'sidebar.enable': 'Ativar',
  'sidebar.disable': 'Desativar',
  'sidebar.isolated': 'Sessão isolada',
  'sidebar.removeTitle': 'Remover web app',
  'sidebar.removeMessage': 'Remover "{name}"?',
  'sidebar.removeIsolatedDetail': 'Os dados de login desta sessão isolada também serão apagados.',
  'sidebar.collapse': 'Recolher barra lateral',
  'sidebar.expand': 'Expandir barra lateral',

  // add web app dialog
  'addApp.title': 'Adicionar web app em {account}',
  'addApp.sharedTitle': 'Sessão da conta',
  'addApp.sharedHelp': 'Usa o login já feito nesta conta (ex.: mesma conta Google para Gmail, Drive e Agenda).',
  'addApp.isolatedTitle': 'Sessão isolada',
  'addApp.isolatedHelp': 'Login próprio e independente só para este app (ex.: um segundo WhatsApp).',
  'addApp.catalog': 'Catálogo',
  'addApp.custom': 'Personalizado',
  'addApp.search': 'Buscar web app...',
  'addApp.empty': 'Nenhum app encontrado. Use a aba "Personalizado".',
  'addApp.namePlaceholder': 'Meu app',

  // edit web app dialog
  'editApp.title': 'Editar web app',
  'editApp.notifications': 'Notificações e contador de não lidas',
  'editApp.muted': 'Silenciar áudio',
  'editApp.enabled': 'Ativado',
  'editApp.session': 'Sessão:',
  'editApp.sessionIsolated': 'isolada (login próprio)',
  'editApp.sessionShared': 'compartilhada com a conta',

  // web app view
  'view.back': 'Voltar',
  'view.forward': 'Avançar',
  'view.reload': 'Recarregar',
  'view.home': 'Página inicial',
  'view.openExternal': 'Abrir no navegador',
  'view.loadFailed': 'Não foi possível carregar {name}',
  'view.retry': 'Tentar novamente',

  // split screen
  'split.drop': 'Solte aqui para dividir a tela',
  'split.dropHint': 'O app abre ao lado dos que já estão na tela.',
  'split.close': 'Fechar painel',
  'split.full': 'É possível mostrar até {max} apps lado a lado.',

  // welcome
  'welcome.title': 'Bem-vindo ao Flame Wolf Channels',
  'welcome.text':
    'Reúna Gmail, WhatsApp, Slack e muitos outros em um só lugar. Comece criando uma conta — cada conta tem sua própria sessão, então você pode usar várias contas Google ao mesmo tempo.',
  'welcome.createFirst': 'Criar minha primeira conta',
  'welcome.noAppsTitle': 'Nenhum web app nesta conta',
  'welcome.noAppsText': 'Adicione apps do catálogo ou qualquer site. Faça login uma vez e a sessão fica salva para esta conta.',
  'welcome.addApp': 'Adicionar web app',
  'welcome.or': 'ou',
  'welcome.import': 'Importar configuração existente',

  // settings
  'settings.title': 'Configurações',
  'settings.themes': 'Temas',
  'settings.language': 'Idioma',
  'settings.languageNote': 'Idioma da interface do Flame Wolf Channels. Os web apps continuam no idioma configurado em cada site.',
  'settings.languageSystem': 'Automático',
  'settings.languageSystemHelp': 'Segue o idioma do sistema ({language}).',
  'settings.appearance': 'Aparência dos web apps',
  'settings.appearanceNote':
    'O tema acima vale só para a interface do Flame Wolf Channels. Dentro de cada web app valem as cores do próprio site; aqui você escolhe se os sites devem abrir no modo claro ou escuro.',
  'settings.appearanceLight': 'Claro',
  'settings.appearanceLightHelp': 'Aparência padrão dos sites.',
  'settings.appearanceSystem': 'Sistema',
  'settings.appearanceSystemHelp': 'Segue a preferência claro/escuro do sistema.',
  'settings.appearanceDark': 'Escuro',
  'settings.appearanceDarkHelp': 'Usa o modo escuro dos sites que o suportam.',
  'settings.general': 'Geral',
  'settings.dnd': 'Não perturbe',
  'settings.dndHelp': 'Bloqueia notificações de todos os web apps.',
  'settings.compact': 'Barra lateral compacta',
  'settings.compactHelp': 'Mostra apenas os ícones dos web apps.',
  'settings.lazy': 'Carregar apps sob demanda',
  'settings.lazyHelp':
    'Abre cada app apenas quando você clicar nele (economiza memória). Desative para receber notificações de todos ao iniciar.',
  'settings.tray': 'Minimizar para a bandeja',
  'settings.trayHelp': 'Fechar a janela mantém o app rodando na bandeja do sistema.',
  'settings.privacy': 'Privacidade e segurança',
  'settings.privacy1': 'Cada conta usa uma partição de navegador própria: cookies e logins nunca se misturam.',
  'settings.privacy2': 'Apps com sessão isolada têm login independente, mesmo dentro da mesma conta.',
  'settings.privacy3': 'Os dados ficam apenas neste computador, em um arquivo JSON local com permissão restrita ao seu usuário.',
  'settings.privacy4': 'Ao excluir uma conta ou app isolado, todos os dados de sessão são apagados do disco.',

  'settings.support': 'Apoie o projeto',
  'settings.supportText': 'O Flame Wolf Channels é gratuito e de código aberto. Se ele te ajuda no dia a dia, considere pagar um café para o desenvolvedor.',
  'settings.supportButton': 'Buy me a coffee',

  // backup
  'backup.title': 'Backup da configuração',
  'backup.text': 'Exporte contas, web apps, fotos e preferências para um arquivo JSON, ou importe um arquivo exportado antes. Logins, cookies e senhas não vão no arquivo.',
  'backup.export': 'Exportar',
  'backup.import': 'Importar',
  'backup.exported': 'Configuração exportada.',
  'backup.imported': 'Configuração importada.',
  'backup.invalidFile': 'Este arquivo não é um backup válido do Flame Wolf Channels.',
  'backup.tooBig': 'O arquivo é grande demais (máximo de 32 MB).',
  'backup.replaceTitle': 'Importar configuração',
  'backup.replaceMessage': 'Todas as contas, web apps e preferências atuais serão substituídos pelo conteúdo do arquivo. Os logins das contas que não estão no arquivo serão apagados.',
  'backup.replaceConfirm': 'Importar e substituir',

  // updates
  'update.title': 'Atualização disponível',
  'update.available': 'Flame Wolf Channels {version} está disponível',
  'update.current': 'Você está usando a versão {version}.',
  'update.whatsNew': 'Novidades',
  'update.hint': 'O download abre no navegador. Instale por cima da versão atual: suas contas, configurações e logins são mantidos.',
  'update.skip': 'Pular esta versão',
  'update.later': 'Depois',
  'update.download': 'Baixar',
  'update.check': 'Procurar atualizações',
  'update.upToDate': 'Você já está na versão mais recente.',

  // language names (in the current UI language)
  'language.pt-BR': 'Português (Brasil)',
  'language.en-US': 'Inglês (EUA)',

  // catalog categories
  'category.google': 'Google',
  'category.messaging': 'Mensagens',
  'category.work': 'Trabalho',
  'category.social': 'Social',
  'category.dev': 'Desenvolvimento',
  'category.ai': 'IA',
} as const satisfies Record<string, string>;

export type TranslationKey = keyof typeof ptBR;
export type Dictionary = Record<TranslationKey, string>;

const enUS: Dictionary = {
  'common.cancel': 'Cancel',
  'common.save': 'Save',
  'common.close': 'Close',
  'common.confirm': 'Confirm',
  'common.remove': 'Remove',
  'common.add': 'Add',
  'common.name': 'Name',
  'common.color': 'Color',
  'common.urlHttps': 'URL (https)',

  'error.generic': 'Something went wrong.',
  'error.invalidField': 'Invalid field ({field}): {message}',
  'error.conflictEmail': 'An account with this e-mail already exists.',
  'error.notFound': 'Item not found.',

  'rail.accounts': 'Accounts',
  'rail.addAccount': 'Add account',
  'rail.dnd': 'Do not disturb',
  'rail.dndOn': 'Do not disturb: on',
  'rail.settings': 'Settings',
  'rail.reportIssue': 'Report an issue',
  'rail.sponsor': 'Support the project',
  'rail.accountDisabled': '{name} (disabled)',

  'account.new': 'New account',
  'account.edit': 'Edit account',
  'account.hint': 'Each account has its own browser session: you can sign in to a different Google account in each one.',
  'account.photo': 'Photo (optional)',
  'account.photoUpload': 'Upload image',
  'account.photoChange': 'Change image',
  'account.namePlaceholder': 'e.g. Personal, Work',
  'account.email': 'E-mail (optional)',
  'account.emailPlaceholder': 'you@gmail.com',
  'account.colorOption': 'Color {color}',
  'account.delete': 'Delete account',
  'account.deleteMessage':
    'The account "{name}", its web apps and all sign-in data (cookies and storage) will be erased. This cannot be undone.',
  'account.deleteConfirm': 'Delete',
  'account.created': 'Account "{name}" created.',
  'account.removed': 'Account removed and session erased.',
  'account.options': 'Account options',
  'account.sound': 'Sound',
  'account.soundHelp': 'Plays audio from this account\'s web apps.',
  'account.notifications': 'Notifications',
  'account.notificationsHelp': 'Shows notifications and unread counters for this account.',
  'account.enabled': 'Account enabled',
  'account.enabledHelp': 'When disabled, the account stays in the list but its web apps are not loaded.',
  'account.editDetails': 'Edit account…',
  'account.disabledTitle': 'Account disabled',
  'account.disabledText': 'The web apps of "{name}" are stopped. Enable the account to use them again.',
  'account.enable': 'Enable account',

  'avatar.badType': 'Choose a PNG, JPG, WEBP, GIF or BMP image.',
  'avatar.tooBig': 'The image must be at most 10 MB.',
  'avatar.unreadable': 'This image could not be read.',
  'avatar.processFailed': 'The image could not be processed.',

  'sidebar.addApp': 'Add web app',
  'sidebar.addAppShort': 'Add app',
  'sidebar.edit': 'Edit',
  'sidebar.mute': 'Mute',
  'sidebar.unmute': 'Unmute',
  'sidebar.notifyOn': 'Turn on notifications',
  'sidebar.notifyOff': 'Turn off notifications',
  'sidebar.enable': 'Enable',
  'sidebar.disable': 'Disable',
  'sidebar.isolated': 'Isolated session',
  'sidebar.removeTitle': 'Remove web app',
  'sidebar.removeMessage': 'Remove "{name}"?',
  'sidebar.removeIsolatedDetail': 'The sign-in data of this isolated session will be erased too.',
  'sidebar.collapse': 'Collapse sidebar',
  'sidebar.expand': 'Expand sidebar',

  'addApp.title': 'Add web app to {account}',
  'addApp.sharedTitle': 'Account session',
  'addApp.sharedHelp': 'Uses the sign-in already done in this account (e.g. the same Google account for Gmail, Drive and Calendar).',
  'addApp.isolatedTitle': 'Isolated session',
  'addApp.isolatedHelp': 'Its own, independent sign-in just for this app (e.g. a second WhatsApp).',
  'addApp.catalog': 'Catalog',
  'addApp.custom': 'Custom',
  'addApp.search': 'Search web apps...',
  'addApp.empty': 'No app found. Use the "Custom" tab.',
  'addApp.namePlaceholder': 'My app',

  'editApp.title': 'Edit web app',
  'editApp.notifications': 'Notifications and unread counter',
  'editApp.muted': 'Mute audio',
  'editApp.enabled': 'Enabled',
  'editApp.session': 'Session:',
  'editApp.sessionIsolated': 'isolated (own sign-in)',
  'editApp.sessionShared': 'shared with the account',

  'view.back': 'Back',
  'view.forward': 'Forward',
  'view.reload': 'Reload',
  'view.home': 'Home page',
  'view.openExternal': 'Open in browser',
  'view.loadFailed': 'Could not load {name}',
  'view.retry': 'Try again',

  // split screen
  'split.drop': 'Drop here to split the screen',
  'split.dropHint': 'The app opens next to the ones already on screen.',
  'split.close': 'Close pane',
  'split.full': 'You can show up to {max} apps side by side.',

  'welcome.title': 'Welcome to Flame Wolf Channels',
  'welcome.text':
    'Bring Gmail, WhatsApp, Slack and many more together in one place. Start by creating an account — each account has its own session, so you can use several Google accounts at the same time.',
  'welcome.createFirst': 'Create my first account',
  'welcome.noAppsTitle': 'No web apps in this account',
  'welcome.noAppsText': 'Add apps from the catalog or any website. Sign in once and the session stays saved for this account.',
  'welcome.addApp': 'Add web app',
  'welcome.or': 'or',
  'welcome.import': 'Import an existing configuration',

  'settings.title': 'Settings',
  'settings.themes': 'Themes',
  'settings.language': 'Language',
  'settings.languageNote': 'Language of the Flame Wolf Channels interface. Web apps keep the language set on each website.',
  'settings.languageSystem': 'Automatic',
  'settings.languageSystemHelp': 'Follows the system language ({language}).',
  'settings.appearance': 'Web apps appearance',
  'settings.appearanceNote':
    'The theme above only applies to the Flame Wolf Channels interface. Inside each web app the website colors apply; here you choose whether websites open in light or dark mode.',
  'settings.appearanceLight': 'Light',
  'settings.appearanceLightHelp': 'Default website appearance.',
  'settings.appearanceSystem': 'System',
  'settings.appearanceSystemHelp': 'Follows the system light/dark preference.',
  'settings.appearanceDark': 'Dark',
  'settings.appearanceDarkHelp': 'Uses the dark mode of websites that support it.',
  'settings.general': 'General',
  'settings.dnd': 'Do not disturb',
  'settings.dndHelp': 'Blocks notifications from every web app.',
  'settings.compact': 'Compact sidebar',
  'settings.compactHelp': 'Shows only the web app icons.',
  'settings.lazy': 'Load apps on demand',
  'settings.lazyHelp': 'Opens each app only when you click it (saves memory). Turn off to get notifications from all of them at startup.',
  'settings.tray': 'Minimize to tray',
  'settings.trayHelp': 'Closing the window keeps the app running in the system tray.',
  'settings.privacy': 'Privacy and security',
  'settings.privacy1': 'Each account uses its own browser partition: cookies and sign-ins never mix.',
  'settings.privacy2': 'Apps with an isolated session have an independent sign-in, even inside the same account.',
  'settings.privacy3': 'Data stays only on this computer, in a local JSON file readable only by your user.',
  'settings.privacy4': 'Deleting an account or an isolated app erases all of its session data from disk.',

  'settings.support': 'Support the project',
  'settings.supportText': 'Flame Wolf Channels is free and open source. If it helps you every day, consider buying the developer a coffee.',
  'settings.supportButton': 'Buy me a coffee',

  // backup
  'backup.title': 'Configuration backup',
  'backup.text': 'Export accounts, web apps, pictures and preferences to a JSON file, or import a file you exported before. Sign-ins, cookies and passwords are never included.',
  'backup.export': 'Export',
  'backup.import': 'Import',
  'backup.exported': 'Configuration exported.',
  'backup.imported': 'Configuration imported.',
  'backup.invalidFile': 'This file is not a valid Flame Wolf Channels backup.',
  'backup.tooBig': 'The file is too large (32 MB maximum).',
  'backup.replaceTitle': 'Import configuration',
  'backup.replaceMessage': 'All current accounts, web apps and preferences will be replaced by the file\'s content. Sign-ins of accounts that are not in the file will be erased.',
  'backup.replaceConfirm': 'Import and replace',

  // updates
  'update.title': 'Update available',
  'update.available': 'Flame Wolf Channels {version} is available',
  'update.current': 'You are using version {version}.',
  'update.whatsNew': 'What\'s new',
  'update.hint': 'The download opens in your browser. Install it over the current version: your accounts, settings and sign-ins are kept.',
  'update.skip': 'Skip this version',
  'update.later': 'Later',
  'update.download': 'Download',
  'update.check': 'Check for updates',
  'update.upToDate': 'You are on the latest version.',

  'language.pt-BR': 'Portuguese (Brazil)',
  'language.en-US': 'English (US)',

  'category.google': 'Google',
  'category.messaging': 'Messaging',
  'category.work': 'Work',
  'category.social': 'Social',
  'category.dev': 'Development',
  'category.ai': 'AI',
};

export type Language = 'pt-BR' | 'en-US';
export const LANGUAGES: readonly Language[] = ['pt-BR', 'en-US'];
/** Each language's own name, shown in the picker whatever the UI language is. */
export const NATIVE_LANGUAGE_NAMES: Record<Language, string> = { 'pt-BR': 'Português (Brasil)', 'en-US': 'English (US)' };

export const DICTIONARIES: Record<Language, Dictionary> = { 'pt-BR': ptBR, 'en-US': enUS };

/** Catalog texts by catalog app id (the backend sends English fallbacks). */
export const CATALOG_TEXTS: Record<Language, Record<string, { name?: string; description: string }>> = {
  'pt-BR': {
    gmail: { description: 'E-mail do Google' },
    'google-calendar': { name: 'Google Agenda', description: 'Agenda e compromissos' },
    'google-drive': { description: 'Arquivos na nuvem' },
    'google-docs': { description: 'Documentos online' },
    'google-meet': { description: 'Videochamadas' },
    'google-chat': { description: 'Chat do Google Workspace' },
    'google-keep': { description: 'Notas rápidas' },
    youtube: { description: 'Vídeos' },
    whatsapp: { description: 'Mensagens' },
    telegram: { description: 'Mensagens' },
    messenger: { description: 'Mensagens' },
    discord: { description: 'Comunidades e voz' },
    slack: { description: 'Comunicação de equipes' },
    teams: { description: 'Comunicação de equipes' },
    outlook: { description: 'E-mail da Microsoft' },
    notion: { description: 'Notas e wikis' },
    trello: { description: 'Quadros Kanban' },
    linkedin: { description: 'Rede profissional' },
    instagram: { description: 'Fotos e mensagens' },
    x: { description: 'Rede social' },
    github: { description: 'Repositórios de código' },
    gitlab: { description: 'Repositórios de código' },
    claude: { description: 'Assistente de IA' },
    chatgpt: { description: 'Assistente de IA' },
  },
  'en-US': {},
};

/** Theme names that are translated (the rest are proper names). */
export const THEME_NAMES: Record<Language, Record<string, string>> = {
  'pt-BR': { 'high-contrast': 'Alto Contraste' },
  'en-US': {},
};
