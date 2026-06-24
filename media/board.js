const vscode = acquireVsCodeApi();
const app = document.getElementById('app');

const state = {
  fileName: 'board.md',
  text: '',
  board: null,
  planMetadata: {},
  cardFooterMetadataKeys: [],
  collapsedSprints: new Set(),
  drag: null,
  editingCard: null,
  editingList: null,
  suppressNextSavedRender: false,
  saveTimer: 0,
};

const sprintColors = [
  { id: 'blue', value: '#0a84ff' },
  { id: 'green', value: '#30d158' },
  { id: 'red', value: '#ff453a' },
  { id: 'orange', value: '#ff9f0a' },
  { id: 'yellow', value: '#ffd60a' },
  { id: 'sky', value: '#64d2ff' },
  { id: 'purple', value: '#bf5af2' },
  { id: 'pink', value: '#ff9fbd' },
  { id: 'gray', value: '#8e8e93' },
];

const sprintIconOptions = [
  'project',
  'rocket',
  'book',
  'bug',
  'gear',
  'beaker',
  'tools',
  'paintcan',
  'package',
  'tag',
  'calendar',
  'milestone',
  'git-branch',
  'repo',
  'archive',
  'inbox',
  'flame',
  'lightbulb',
  'graph',
  'tasklist',
];

// Bundled Bootstrap Icons SVG paths keep the webview self-contained without a font or runtime dependency.
const icons = {
  "check": "<path d=\"M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z\"/>",
  "check-circle": "<path d=\"M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16\"/><path d=\"m10.97 4.97-.02.022-3.473 4.425-2.093-2.094a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-1.071-1.05\"/>",
  "circle": "<path d=\"M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16\"/>",
  "chevron-down": "<path fill-rule=\"evenodd\" d=\"M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708\"/>",
  "chevron-right": "<path fill-rule=\"evenodd\" d=\"M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708\"/>",
  "add": "<path fill-rule=\"evenodd\" d=\"M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2\"/>",
  "more-horizontal": "<path d=\"M3 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3m5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3m5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3\"/>",
  "trash": "<path d=\"M6.5 1h3a.5.5 0 0 1 .5.5v1H6v-1a.5.5 0 0 1 .5-.5M11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3A1.5 1.5 0 0 0 5 1.5v1H1.5a.5.5 0 0 0 0 1h.538l.853 10.66A2 2 0 0 0 4.885 16h6.23a2 2 0 0 0 1.994-1.84l.853-10.66h.538a.5.5 0 0 0 0-1zm1.958 1-.846 10.58a1 1 0 0 1-.997.92h-6.23a1 1 0 0 1-.997-.92L3.042 3.5zm-7.487 1a.5.5 0 0 1 .528.47l.5 8.5a.5.5 0 0 1-.998.06L5 5.03a.5.5 0 0 1 .47-.53Zm5.058 0a.5.5 0 0 1 .47.53l-.5 8.5a.5.5 0 1 1-.998-.06l.5-8.5a.5.5 0 0 1 .528-.47M8 4.5a.5.5 0 0 1 .5.5v8.5a.5.5 0 0 1-1 0V5a.5.5 0 0 1 .5-.5\"/>",
  "project": "<path d=\"M13.5 1a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1zm-11-1a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2z\"/> <path d=\"M6.5 3a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1zm-4 0a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1zm8 0a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1z\"/>",
  "rocket": "<path d=\"M9.752 6.193c.599.6 1.73.437 2.528-.362s.96-1.932.362-2.531c-.599-.6-1.73-.438-2.528.361-.798.8-.96 1.933-.362 2.532\"/> <path d=\"M15.811 3.312c-.363 1.534-1.334 3.626-3.64 6.218l-.24 2.408a2.56 2.56 0 0 1-.732 1.526L8.817 15.85a.51.51 0 0 1-.867-.434l.27-1.899c.04-.28-.013-.593-.131-.956a9 9 0 0 0-.249-.657l-.082-.202c-.815-.197-1.578-.662-2.191-1.277-.614-.615-1.079-1.379-1.275-2.195l-.203-.083a10 10 0 0 0-.655-.248c-.363-.119-.675-.172-.955-.132l-1.896.27A.51.51 0 0 1 .15 7.17l2.382-2.386c.41-.41.947-.67 1.524-.734h.006l2.4-.238C9.005 1.55 11.087.582 12.623.208c.89-.217 1.59-.232 2.08-.188.244.023.435.06.57.093q.1.026.16.045c.184.06.279.13.351.295l.029.073a3.5 3.5 0 0 1 .157.721c.055.485.051 1.178-.159 2.065m-4.828 7.475.04-.04-.107 1.081a1.54 1.54 0 0 1-.44.913l-1.298 1.3.054-.38c.072-.506-.034-.993-.172-1.418a9 9 0 0 0-.164-.45c.738-.065 1.462-.38 2.087-1.006M5.205 5c-.625.626-.94 1.351-1.004 2.09a9 9 0 0 0-.45-.164c-.424-.138-.91-.244-1.416-.172l-.38.054 1.3-1.3c.245-.246.566-.401.91-.44l1.08-.107zm9.406-3.961c-.38-.034-.967-.027-1.746.163-1.558.38-3.917 1.496-6.937 4.521-.62.62-.799 1.34-.687 2.051.107.676.483 1.362 1.048 1.928.564.565 1.25.941 1.924 1.049.71.112 1.429-.067 2.048-.688 3.079-3.083 4.192-5.444 4.556-6.987.183-.771.18-1.345.138-1.713a3 3 0 0 0-.045-.283 3 3 0 0 0-.3-.041Z\"/> <path d=\"M7.009 12.139a7.6 7.6 0 0 1-1.804-1.352A7.6 7.6 0 0 1 3.794 8.86c-1.102.992-1.965 5.054-1.839 5.18.125.126 3.936-.896 5.054-1.902Z\"/>",
  "book": "<path d=\"M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783\"/>",
  "bug": "<path d=\"M4.355.522a.5.5 0 0 1 .623.333l.291.956A5 5 0 0 1 8 1c1.007 0 1.946.298 2.731.811l.29-.956a.5.5 0 1 1 .957.29l-.41 1.352A5 5 0 0 1 13 6h.5a.5.5 0 0 0 .5-.5V5a.5.5 0 0 1 1 0v.5A1.5 1.5 0 0 1 13.5 7H13v1h1.5a.5.5 0 0 1 0 1H13v1h.5a1.5 1.5 0 0 1 1.5 1.5v.5a.5.5 0 1 1-1 0v-.5a.5.5 0 0 0-.5-.5H13a5 5 0 0 1-10 0h-.5a.5.5 0 0 0-.5.5v.5a.5.5 0 1 1-1 0v-.5A1.5 1.5 0 0 1 2.5 10H3V9H1.5a.5.5 0 0 1 0-1H3V7h-.5A1.5 1.5 0 0 1 1 5.5V5a.5.5 0 0 1 1 0v.5a.5.5 0 0 0 .5.5H3c0-1.364.547-2.601 1.432-3.503l-.41-1.352a.5.5 0 0 1 .333-.623M4 7v4a4 4 0 0 0 3.5 3.97V7zm4.5 0v7.97A4 4 0 0 0 12 11V7zM12 6a4 4 0 0 0-1.334-2.982A3.98 3.98 0 0 0 8 2a3.98 3.98 0 0 0-2.667 1.018A4 4 0 0 0 4 6z\"/>",
  "gear": "<path d=\"M8 4.754a3.246 3.246 0 1 0 0 6.492 3.246 3.246 0 0 0 0-6.492M5.754 8a2.246 2.246 0 1 1 4.492 0 2.246 2.246 0 0 1-4.492 0\"/> <path d=\"M9.796 1.343c-.527-1.79-3.065-1.79-3.592 0l-.094.319a.873.873 0 0 1-1.255.52l-.292-.16c-1.64-.892-3.433.902-2.54 2.541l.159.292a.873.873 0 0 1-.52 1.255l-.319.094c-1.79.527-1.79 3.065 0 3.592l.319.094a.873.873 0 0 1 .52 1.255l-.16.292c-.892 1.64.901 3.434 2.541 2.54l.292-.159a.873.873 0 0 1 1.255.52l.094.319c.527 1.79 3.065 1.79 3.592 0l.094-.319a.873.873 0 0 1 1.255-.52l.292.16c1.64.893 3.434-.902 2.54-2.541l-.159-.292a.873.873 0 0 1 .52-1.255l.319-.094c1.79-.527 1.79-3.065 0-3.592l-.319-.094a.873.873 0 0 1-.52-1.255l.16-.292c.893-1.64-.902-3.433-2.541-2.54l-.292.159a.873.873 0 0 1-1.255-.52zm-2.633.283c.246-.835 1.428-.835 1.674 0l.094.319a1.873 1.873 0 0 0 2.693 1.115l.291-.16c.764-.415 1.6.42 1.184 1.185l-.159.292a1.873 1.873 0 0 0 1.116 2.692l.318.094c.835.246.835 1.428 0 1.674l-.319.094a1.873 1.873 0 0 0-1.115 2.693l.16.291c.415.764-.42 1.6-1.185 1.184l-.291-.159a1.873 1.873 0 0 0-2.693 1.116l-.094.318c-.246.835-1.428.835-1.674 0l-.094-.319a1.873 1.873 0 0 0-2.692-1.115l-.292.16c-.764.415-1.6-.42-1.184-1.185l.159-.291A1.873 1.873 0 0 0 1.945 8.93l-.319-.094c-.835-.246-.835-1.428 0-1.674l.319-.094A1.873 1.873 0 0 0 3.06 4.377l-.16-.292c-.415-.764.42-1.6 1.185-1.184l.292.159a1.873 1.873 0 0 0 2.692-1.115z\"/>",
  "beaker": "<path d=\"M13.354.646a1.207 1.207 0 0 0-1.708 0L8.5 3.793l-.646-.647a.5.5 0 1 0-.708.708L8.293 5l-7.147 7.146A.5.5 0 0 0 1 12.5v1.793l-.854.853a.5.5 0 1 0 .708.707L1.707 15H3.5a.5.5 0 0 0 .354-.146L11 7.707l1.146 1.147a.5.5 0 0 0 .708-.708l-.647-.646 3.147-3.146a1.207 1.207 0 0 0 0-1.708zM2 12.707l7-7L10.293 7l-7 7H2z\"/>",
  "tools": "<path d=\"M1 0 0 1l2.2 3.081a1 1 0 0 0 .815.419h.07a1 1 0 0 1 .708.293l2.675 2.675-2.617 2.654A3.003 3.003 0 0 0 0 13a3 3 0 1 0 5.878-.851l2.654-2.617.968.968-.305.914a1 1 0 0 0 .242 1.023l3.27 3.27a.997.997 0 0 0 1.414 0l1.586-1.586a.997.997 0 0 0 0-1.414l-3.27-3.27a1 1 0 0 0-1.023-.242L10.5 9.5l-.96-.96 2.68-2.643A3.005 3.005 0 0 0 16 3q0-.405-.102-.777l-2.14 2.141L12 4l-.364-1.757L13.777.102a3 3 0 0 0-3.675 3.68L7.462 6.46 4.793 3.793a1 1 0 0 1-.293-.707v-.071a1 1 0 0 0-.419-.814zm9.646 10.646a.5.5 0 0 1 .708 0l2.914 2.915a.5.5 0 0 1-.707.707l-2.915-2.914a.5.5 0 0 1 0-.708M3 11l.471.242.529.026.287.445.445.287.026.529L5 13l-.242.471-.026.529-.445.287-.287.445-.529.026L3 15l-.471-.242L2 14.732l-.287-.445L1.268 14l-.026-.529L1 13l.242-.471.026-.529.445-.287.287-.445.529-.026z\"/>",
  "paintcan": "<path d=\"M6.192 2.78c-.458-.677-.927-1.248-1.35-1.643a3 3 0 0 0-.71-.515c-.217-.104-.56-.205-.882-.02-.367.213-.427.63-.43.896-.003.304.064.664.173 1.044.196.687.556 1.528 1.035 2.402L.752 8.22c-.277.277-.269.656-.218.918.055.283.187.593.36.903.348.627.92 1.361 1.626 2.068.707.707 1.441 1.278 2.068 1.626.31.173.62.305.903.36.262.05.64.059.918-.218l5.615-5.615c.118.257.092.512.05.939-.03.292-.068.665-.073 1.176v.123h.003a1 1 0 0 0 1.993 0H14v-.057a1 1 0 0 0-.004-.117c-.055-1.25-.7-2.738-1.86-3.494a4 4 0 0 0-.211-.434c-.349-.626-.92-1.36-1.627-2.067S8.857 3.052 8.23 2.704c-.31-.172-.62-.304-.903-.36-.262-.05-.64-.058-.918.219zM4.16 1.867c.381.356.844.922 1.311 1.632l-.704.705c-.382-.727-.66-1.402-.813-1.938a3.3 3.3 0 0 1-.131-.673q.137.09.337.274m.394 3.965c.54.852 1.107 1.567 1.607 2.033a.5.5 0 1 0 .682-.732c-.453-.422-1.017-1.136-1.564-2.027l1.088-1.088q.081.181.183.365c.349.627.92 1.361 1.627 2.068.706.707 1.44 1.278 2.068 1.626q.183.103.365.183l-4.861 4.862-.068-.01c-.137-.027-.342-.104-.608-.252-.524-.292-1.186-.8-1.846-1.46s-1.168-1.32-1.46-1.846c-.147-.265-.225-.47-.251-.607l-.01-.068zm2.87-1.935a2.4 2.4 0 0 1-.241-.561c.135.033.324.11.562.241.524.292 1.186.8 1.846 1.46.45.45.83.901 1.118 1.31a3.5 3.5 0 0 0-1.066.091 11 11 0 0 1-.76-.694c-.66-.66-1.167-1.322-1.458-1.847z\"/>",
  "package": "<path d=\"M8.186 1.113a.5.5 0 0 0-.372 0L1.846 3.5l2.404.961L10.404 2zm3.564 1.426L5.596 5 8 5.961 14.154 3.5zm3.25 1.7-6.5 2.6v7.922l6.5-2.6V4.24zM7.5 14.762V6.838L1 4.239v7.923zM7.443.184a1.5 1.5 0 0 1 1.114 0l7.129 2.852A.5.5 0 0 1 16 3.5v8.662a1 1 0 0 1-.629.928l-7.185 2.874a.5.5 0 0 1-.372 0L.63 13.09a1 1 0 0 1-.63-.928V3.5a.5.5 0 0 1 .314-.464z\"/>",
  "tag": "<path d=\"M6 4.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0m-1 0a.5.5 0 1 0-1 0 .5.5 0 0 0 1 0\"/> <path d=\"M2 1h4.586a1 1 0 0 1 .707.293l7 7a1 1 0 0 1 0 1.414l-4.586 4.586a1 1 0 0 1-1.414 0l-7-7A1 1 0 0 1 1 6.586V2a1 1 0 0 1 1-1m0 5.586 7 7L13.586 9l-7-7H2z\"/>",
  "calendar": "<path d=\"M11 6.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5z\"/> <path d=\"M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5M1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4z\"/>",
  "milestone": "<path d=\"M7 7V1.414a1 1 0 0 1 2 0V2h5a1 1 0 0 1 .8.4l.975 1.3a.5.5 0 0 1 0 .6L14.8 5.6a1 1 0 0 1-.8.4H9v10H7v-5H2a1 1 0 0 1-.8-.4L.225 9.3a.5.5 0 0 1 0-.6L1.2 7.4A1 1 0 0 1 2 7zm1 3V8H2l-.75 1L2 10zm0-5h6l.75-1L14 3H8z\"/>",
  "git-branch": "<path fill-rule=\"evenodd\" d=\"M6 3.5A1.5 1.5 0 0 1 7.5 2h1A1.5 1.5 0 0 1 10 3.5v1A1.5 1.5 0 0 1 8.5 6v1H14a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-1 0V8h-5v.5a.5.5 0 0 1-1 0V8h-5v.5a.5.5 0 0 1-1 0v-1A.5.5 0 0 1 2 7h5.5V6A1.5 1.5 0 0 1 6 4.5zM8.5 5a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5h-1a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5zM0 11.5A1.5 1.5 0 0 1 1.5 10h1A1.5 1.5 0 0 1 4 11.5v1A1.5 1.5 0 0 1 2.5 14h-1A1.5 1.5 0 0 1 0 12.5zm1.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5zm4.5.5A1.5 1.5 0 0 1 7.5 10h1a1.5 1.5 0 0 1 1.5 1.5v1A1.5 1.5 0 0 1 8.5 14h-1A1.5 1.5 0 0 1 6 12.5zm1.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5zm4.5.5a1.5 1.5 0 0 1 1.5-1.5h1a1.5 1.5 0 0 1 1.5 1.5v1a1.5 1.5 0 0 1-1.5 1.5h-1a1.5 1.5 0 0 1-1.5-1.5zm1.5-.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5z\"/>",
  "repo": "<path fill-rule=\"evenodd\" d=\"M8.646 5.646a.5.5 0 0 1 .708 0l2 2a.5.5 0 0 1 0 .708l-2 2a.5.5 0 0 1-.708-.708L10.293 8 8.646 6.354a.5.5 0 0 1 0-.708m-1.292 0a.5.5 0 0 0-.708 0l-2 2a.5.5 0 0 0 0 .708l2 2a.5.5 0 0 0 .708-.708L5.707 8l1.647-1.646a.5.5 0 0 0 0-.708\"/> <path d=\"M3 0h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-1h1v1a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v1H1V2a2 2 0 0 1 2-2\"/> <path d=\"M1 5v-.5a.5.5 0 0 1 1 0V5h.5a.5.5 0 0 1 0 1h-2a.5.5 0 0 1 0-1zm0 3v-.5a.5.5 0 0 1 1 0V8h.5a.5.5 0 0 1 0 1h-2a.5.5 0 0 1 0-1zm0 3v-.5a.5.5 0 0 1 1 0v.5h.5a.5.5 0 0 1 0 1h-2a.5.5 0 0 1 0-1z\"/>",
  "archive": "<path d=\"M0 2a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1v7.5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 1 12.5V5a1 1 0 0 1-1-1zm2 3v7.5A1.5 1.5 0 0 0 3.5 14h9a1.5 1.5 0 0 0 1.5-1.5V5zm13-3H1v2h14zM5 7.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5a.5.5 0 0 1-.5-.5\"/>",
  "inbox": "<path d=\"M4.98 4a.5.5 0 0 0-.39.188L1.54 8H6a.5.5 0 0 1 .5.5 1.5 1.5 0 1 0 3 0A.5.5 0 0 1 10 8h4.46l-3.05-3.812A.5.5 0 0 0 11.02 4zm9.954 5H10.45a2.5 2.5 0 0 1-4.9 0H1.066l.32 2.562a.5.5 0 0 0 .497.438h12.234a.5.5 0 0 0 .496-.438zM3.809 3.563A1.5 1.5 0 0 1 4.981 3h6.038a1.5 1.5 0 0 1 1.172.563l3.7 4.625a.5.5 0 0 1 .105.374l-.39 3.124A1.5 1.5 0 0 1 14.117 13H1.883a1.5 1.5 0 0 1-1.489-1.314l-.39-3.124a.5.5 0 0 1 .106-.374z\"/>",
  "flame": "<path d=\"M8 16c3.314 0 6-2 6-5.5 0-1.5-.5-4-2.5-6 .25 1.5-1.25 2-1.25 2C11 4 9 .5 6 0c.357 2 .5 4-2 6-1.25 1-2 2.729-2 4.5C2 14 4.686 16 8 16m0-1c-1.657 0-3-1-3-2.75 0-.75.25-2 1.25-3C6.125 10 7 10.5 7 10.5c-.375-1.25.5-3.25 2-3.5-.179 1-.25 2 1 3 .625.5 1 1.364 1 2.25C11 14 9.657 15 8 15\"/>",
  "lightbulb": "<path d=\"M2 6a6 6 0 1 1 10.174 4.31c-.203.196-.359.4-.453.619l-.762 1.769A.5.5 0 0 1 10.5 13a.5.5 0 0 1 0 1 .5.5 0 0 1 0 1l-.224.447a1 1 0 0 1-.894.553H6.618a1 1 0 0 1-.894-.553L5.5 15a.5.5 0 0 1 0-1 .5.5 0 0 1 0-1 .5.5 0 0 1-.46-.302l-.761-1.77a2 2 0 0 0-.453-.618A5.98 5.98 0 0 1 2 6m6-5a5 5 0 0 0-3.479 8.592c.263.254.514.564.676.941L5.83 12h4.342l.632-1.467c.162-.377.413-.687.676-.941A5 5 0 0 0 8 1\"/>",
  "graph": "<path d=\"M4 11H2v3h2zm5-4H7v7h2zm5-5v12h-2V2zm-2-1a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1zM6 7a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1zm-5 4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1z\"/>",
  "tasklist": "<path d=\"M14.5 3a.5.5 0 0 1 .5.5v9a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5zm-13-1A1.5 1.5 0 0 0 0 3.5v9A1.5 1.5 0 0 0 1.5 14h13a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 14.5 2z\"/> <path d=\"M7 5.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5a.5.5 0 0 1-.5-.5m-1.496-.854a.5.5 0 0 1 0 .708l-1.5 1.5a.5.5 0 0 1-.708 0l-.5-.5a.5.5 0 1 1 .708-.708l.146.147 1.146-1.147a.5.5 0 0 1 .708 0M7 9.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5a.5.5 0 0 1-.5-.5m-1.496-.854a.5.5 0 0 1 0 .708l-1.5 1.5a.5.5 0 0 1-.708 0l-.5-.5a.5.5 0 0 1 .708-.708l.146.147 1.146-1.147a.5.5 0 0 1 .708 0\"/>",
  "hash": "<path d=\"M8.39 12.648a1 1 0 0 0-.015.18c0 .305.21.508.5.508.266 0 .492-.172.555-.477l.554-2.703h1.204c.421 0 .617-.234.617-.547 0-.312-.188-.53-.617-.53h-.985l.516-2.524h1.265c.43 0 .618-.227.618-.547 0-.313-.188-.524-.618-.524h-1.046l.476-2.304a1 1 0 0 0 .016-.164.51.51 0 0 0-.516-.516.54.54 0 0 0-.539.43l-.523 2.554H7.617l.477-2.304c.008-.04.015-.118.015-.164a.51.51 0 0 0-.523-.516.54.54 0 0 0-.531.43L6.53 5.484H5.414c-.43 0-.617.22-.617.532s.187.539.617.539h.906l-.515 2.523H4.609c-.421 0-.609.219-.609.531s.188.547.61.547h.976l-.516 2.492c-.008.04-.015.125-.015.18 0 .305.21.508.5.508.265 0 .492-.172.554-.477l.555-2.703h2.242zm-1-6.109h2.266l-.515 2.563H6.859l.532-2.563z\"/>",
};

window.addEventListener('message', (event) => {
  const message = event.data;

  if (message.type === 'load') {
    const scrollSnapshot = state.board ? captureScrollSnapshot() : null;
    state.fileName = message.fileName || 'board.md';
    state.text = message.text || '';
    state.cardFooterMetadataKeys = Array.isArray(message.cardFooterMetadataKeys) ? message.cardFooterMetadataKeys : [];
    state.planMetadata = message.planMetadata || {};
    state.board = parseBoard(state.text);
    render(scrollSnapshot);
  } else if (message.type === 'saved') {
    state.planMetadata = message.planMetadata || state.planMetadata;
    if (state.suppressNextSavedRender) {
      state.suppressNextSavedRender = false;
      return;
    }
    render(captureScrollSnapshot());
  } else if (message.type === 'error') {
    showError(message.message || 'Unknown error');
  }
});

function parseBoard(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const board = { frontmatterLines: [], tagColors: {}, sprints: [] };
  let cursor = 0;

  if (lines[0] === '---') {
    const end = lines.findIndex((line, index) => index > 0 && line === '---');
    if (end > 0) {
      board.frontmatterLines = lines.slice(0, end + 1);
      board.tagColors = parseTagColors(board.frontmatterLines);
      cursor = end + 1;
      while (lines[cursor] === '') cursor++;
    }
  }

  const contentEnd = lines.length;

  let currentSprint = null;
  let currentList = null;

  const ensureSprint = () => {
    if (!currentSprint) {
      currentSprint = { id: '', title: 'Kanban', color: '', icon: '', lists: [] };
      board.sprints.push(currentSprint);
    }
    return currentSprint;
  };

  for (let index = cursor; index < contentEnd; index++) {
    const line = lines[index];
    const h1 = line.match(/^#\s+(.+)$/);
    const h2 = line.match(/^##\s+(.+)$/);
    const task = line.match(/^\s*[-+*]\s+\[([^\]])\]\s?(.*)$/);

    if (h1) {
      currentSprint = { id: '', ...parseSprintHeading(h1[1]), lists: [] };
      board.sprints.push(currentSprint);
      currentList = null;
      continue;
    }

    if (h2) {
      currentList = { id: '', title: h2[1].trim(), cards: [] };
      ensureSprint().lists.push(currentList);
      continue;
    }

    if (task) {
      if (!currentList) {
        currentList = { id: '', title: 'Inbox', cards: [] };
        ensureSprint().lists.push(currentList);
      }

      const contentLines = [task[2] || ''];
      while (isTaskContinuation(lines, index + 1, contentEnd)) {
        contentLines.push(lines[index + 1]);
        index++;
      }
      currentList.cards.push(makeCard(task[1], contentLines));
    }
  }

  if (!board.sprints.length) board.sprints.push({ id: '', title: 'Kanban', color: '', icon: '', lists: [] });
  refreshIds(board);
  return board;
}

function parseSprintHeading(rawTitle) {
  const match = String(rawTitle || '').match(/^(.*?)\s*<!--\s*([^>]+?)\s*-->\s*$/);
  const metadata = match ? match[2] : '';
  const hasKanbanMetadata = /\bmkb-(?:color|icon):/i.test(metadata);
  const colorMatch = metadata.match(/(?:^|[;\s])mkb-color:\s*([a-z0-9_-]+)/i);
  const iconMatch = metadata.match(/(?:^|[;\s])mkb-icon:\s*([a-z0-9_-]+)/i);
  const color = colorMatch && sprintColors.some((option) => option.id === colorMatch[1]) ? colorMatch[1] : '';
  const sprintIcon = iconMatch && sprintIconOptions.includes(iconMatch[1]) ? iconMatch[1] : '';
  return {
    title: String(match && hasKanbanMetadata ? match[1] : rawTitle).trim(),
    color: hasKanbanMetadata ? color : '',
    icon: hasKanbanMetadata ? sprintIcon : '',
  };
}

function makeCard(check, contentLines) {
  const parsed = parseCardText(contentLines);
  return {
    id: '',
    check,
    title: parsed.title,
    planLink: parsed.planLink,
    tags: parsed.tags,
    contentLines: serializeCardContentLines(parsed),
  };
}

function isTaskContinuation(lines, index, contentEnd) {
  if (index >= contentEnd) return false;

  const line = lines[index];
  if (/^(?:\t| {2,})/.test(line)) return true;
  if (!/^\s*$/.test(line)) return false;

  for (let cursor = index + 1; cursor < contentEnd; cursor++) {
    const nextLine = lines[cursor];
    if (/^\s*$/.test(nextLine)) continue;
    if (/^#{1,2}\s+/.test(nextLine) || /^\s*[-+*]\s+\[[^\]]\]\s?/.test(nextLine)) return false;
    return /^(?:\t| {2,})/.test(nextLine);
  }

  return false;
}

function parseCardText(content) {
  let working = normalizeCardContent(content).join('\n');
  const tags = extractTags(working);
  let planLink = '';

  working = working.replace(/!?\[([^\]]*)\]\(([^)]+)\)/g, (match, label, target) => {
    const cleanTarget = target.trim();
    if (!planLink && isPlanLinkLabel(label)) {
      planLink = cleanTarget;
      return ' ';
    }
    return match;
  });

  working = working.replace(/(^|\s)#[A-Za-z0-9/_-]+/g, '$1');

  return {
    title: trimBlankLines(
      working
        .split('\n')
        .map((line) => line.replace(/[ \t]+/g, ' ').trim())
        .join('\n')
    ),
    planLink,
    tags,
  };
}

function normalizeCardContent(content) {
  const lines = Array.isArray(content) ? content : String(content).replace(/\r\n?/g, '\n').split('\n');
  return lines.map((line, index) => {
    if (index === 0) return String(line || '').trim();
    return stripTaskContinuationIndent(String(line || '')).trimEnd();
  });
}

function stripTaskContinuationIndent(line) {
  if (line.startsWith('\t')) return line.slice(1);
  if (line.startsWith('    ')) return line.slice(4);
  return line.replace(/^ {2,3}/, '');
}

function trimBlankLines(value) {
  const lines = String(value).split('\n');
  while (lines.length && lines[0].trim() === '') lines.shift();
  while (lines.length && lines[lines.length - 1].trim() === '') lines.pop();
  return lines.join('\n');
}

function isPlanLinkLabel(value) {
  const label = String(value || '').trim().toLowerCase();
  return label === 'plan';
}

function serializeCardText(card) {
  const title = trimBlankLines(card.title || '');
  const metadata = [];
  if (card.planLink) metadata.push(`[plan](${card.planLink})`);
  metadata.push(...card.tags);

  if (!metadata.length) return title;
  if (!title) return metadata.join(' ');
  if (title.includes('\n')) return `${title}\n${metadata.join(' ')}`;
  return [title, ...metadata].join(' ');
}

function serializeCardContentLines(card) {
  return serializeCardText(card).split('\n');
}

function serializeCardMarkdown(card) {
  const [firstLine = '', ...continuationLines] = serializeCardContentLines(card);
  return [`- [${card.check}] ${firstLine}`, ...continuationLines.map((line) => `\t${line}`)];
}

function serializeBoard(board) {
  const lines = [];
  const frontmatterLines = serializeFrontmatter(board.frontmatterLines, board.tagColors);
  if (frontmatterLines.length) lines.push(...frontmatterLines, '');

  board.sprints.forEach((sprint) => {
    lines.push(`# ${serializeSprintHeading(sprint)}`, '');
    sprint.lists.forEach((list) => {
      lines.push(`## ${list.title}`, '');
      list.cards.forEach((card) => {
        lines.push(...serializeCardMarkdown(card));
      });
      lines.push('');
    });
  });

  trimBlankEnd(lines);
  return `${lines.join('\n')}\n`;
}

function parseTagColors(frontmatterLines) {
  const tagColors = {};
  const content = frontmatterLines.slice(1, -1);
  const start = content.findIndex((line) => line.trim() === 'kanbanTagColors:');
  if (start < 0) return tagColors;

  for (let index = start + 1; index < content.length; index++) {
    const line = content[index];
    if (!/^\s+/.test(line)) break;
    const match = line.match(/^\s+([A-Za-z0-9/_-]+):\s*([A-Za-z0-9_-]+)\s*$/);
    if (!match) continue;
    const color = getTagColorValue(match[2]) ? match[2] : '';
    if (color) tagColors[normalizeTagKey(match[1])] = color;
  }

  return tagColors;
}

function serializeFrontmatter(frontmatterLines, tagColors) {
  const cleanTagColors = Object.fromEntries(
    Object.entries(tagColors || {})
      .filter(([tagKey, colorId]) => normalizeTagKey(tagKey) && getTagColorValue(colorId))
      .map(([tagKey, colorId]) => [normalizeTagKey(tagKey), colorId])
      .sort(([first], [second]) => first.localeCompare(second))
  );
  const hasTagColors = Object.keys(cleanTagColors).length > 0;
  const sourceLines = frontmatterLines.length ? frontmatterLines : hasTagColors ? ['---', '---'] : [];
  if (!sourceLines.length) return [];

  const body = sourceLines.slice(1, -1);
  const nextBody = [];
  for (let index = 0; index < body.length; index++) {
    if (body[index].trim() !== 'kanbanTagColors:') {
      nextBody.push(body[index]);
      continue;
    }

    while (index + 1 < body.length && /^\s+/.test(body[index + 1])) index++;
  }

  trimBlankEnd(nextBody);
  if (hasTagColors) {
    if (nextBody.length) nextBody.push('');
    nextBody.push('kanbanTagColors:');
    Object.entries(cleanTagColors).forEach(([tagKey, colorId]) => {
      nextBody.push(`  ${tagKey}: ${colorId}`);
    });
  }

  return ['---', ...nextBody, '---'];
}

function serializeSprintHeading(sprint) {
  const title = String(sprint.title || '').trim() || 'Kanban';
  const metadata = [];
  if (sprint.color) metadata.push(`mkb-color: ${sprint.color}`);
  if (sprint.icon) metadata.push(`mkb-icon: ${sprint.icon}`);
  if (!metadata.length) return title;
  return `${title} <!-- ${metadata.join('; ')} -->`;
}

function icon(name, className = '') {
  const paths = icons[name];
  if (!paths) return '';
  const classAttribute = className ? ` mkb-icon ${className}` : ' mkb-icon';
  return `<svg class="${classAttribute.trim()}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">${paths}</svg>`;
}

function render(scrollSnapshot) {
  if (!state.board) return;
  refreshIds(state.board);

  app.innerHTML = `
    <section class="mkb-shell container-fluid px-0">
      <div class="mkb-board">${state.board.sprints.map(renderSprint).join('')}</div>
    </section>
  `;

  bindEvents();
  initializeBootstrapDropdowns();
  restoreScrollSnapshot(scrollSnapshot);
  focusEditingCard();
  focusEditingList();
}

function captureScrollSnapshot() {
  const snapshot = {
    windowX: window.scrollX,
    windowY: window.scrollY,
    board: null,
    listRails: {},
  };
  const boardEl = app.querySelector('.mkb-board');
  if (boardEl) {
    snapshot.board = {
      left: boardEl.scrollLeft,
      top: boardEl.scrollTop,
    };
  }

  app.querySelectorAll('[data-list-rail]').forEach((element) => {
    snapshot.listRails[element.dataset.listRail] = {
      left: element.scrollLeft,
      top: element.scrollTop,
    };
  });

  return snapshot;
}

function restoreScrollSnapshot(snapshot) {
  if (!snapshot) return;

  const apply = () => {
    window.scrollTo(snapshot.windowX, snapshot.windowY);

    const boardEl = app.querySelector('.mkb-board');
    if (boardEl && snapshot.board) {
      boardEl.scrollLeft = snapshot.board.left;
      boardEl.scrollTop = snapshot.board.top;
    }

    Object.entries(snapshot.listRails).forEach(([listRail, scroll]) => {
      const element = app.querySelector(`[data-list-rail="${listRail}"]`);
      if (!element) return;
      element.scrollLeft = scroll.left;
      element.scrollTop = scroll.top;
    });
  };

  apply();
  window.requestAnimationFrame(apply);
}

function renderSprint(sprint, sprintIndex) {
  const collapsed = state.collapsedSprints.has(sprint.id);
  const cardCount = sprint.lists.reduce((sum, list) => sum + list.cards.length, 0);
  const color = getSprintColorValue(sprint.color);

  return `
    <section class="mkb-sprint ${collapsed ? 'is-collapsed' : ''}" data-sprint-index="${sprintIndex}" data-sprint-id="${sprint.id}" ${color ? `style="--mkb-sprint-color: ${escapeAttribute(color)};"` : ''}>
      <header class="mkb-sprint-header">
        <button type="button" class="btn btn-sm mkb-icon-button" data-action="toggle-sprint" aria-label="Toggle sprint">${icon(collapsed ? 'chevron-right' : 'chevron-down')}</button>
        <div class="dropdown mkb-sprint-title-wrap">
          <button type="button" class="btn btn-sm dropdown-toggle mkb-sprint-title" data-bs-toggle="dropdown" data-bs-auto-close="outside" data-bs-offset="0,6" data-sprint-dropdown="${sprintIndex}" aria-label="Edit sprint" aria-expanded="false">
            ${sprint.icon ? icon(sprint.icon, 'mkb-sprint-title-icon') : ''}
            <span>${escapeHtml(sprint.title)}</span>
          </button>
          ${renderSprintMenu(sprint, sprintIndex)}
        </div>
        <div class="mkb-sprint-count">${sprint.lists.length} lists &middot; ${cardCount} cards</div>
      </header>
      ${
        collapsed
          ? ''
          : `<div class="mkb-lists" data-list-rail="${sprintIndex}">
              ${sprint.lists.map((list, listIndex) => renderList(list, sprintIndex, listIndex)).join('')}
            </div>`
      }
    </section>
  `;
}

function renderSprintMenu(sprint, sprintIndex) {
  const defaultSwatch = `<button type="button" class="btn mkb-sprint-color is-default ${!sprint.color ? 'is-selected' : ''}" data-action="select-sprint-color" data-sprint-index="${sprintIndex}" data-sprint-color="" aria-label="Default sprint color"></button>`;

  return `
    <div class="dropdown-menu mkb-sprint-menu" data-sprint-menu="${sprintIndex}">
      <div class="mkb-sprint-menu-section">
        <div class="mkb-sprint-menu-label">Title</div>
        <input class="form-control form-control-sm mkb-sprint-title-input" data-sprint-title-input="${sprintIndex}" value="${escapeAttribute(sprint.title)}" aria-label="Sprint title">
      </div>
      <div class="mkb-sprint-menu-section">
        <div class="mkb-sprint-menu-label">Icon</div>
        <div class="mkb-sprint-icons" aria-label="Sprint icon">
          ${sprintIconOptions
            .map(
              (option) =>
                `<button type="button" class="btn mkb-sprint-icon-option ${sprint.icon === option ? 'is-selected' : ''}" data-action="select-sprint-icon" data-sprint-index="${sprintIndex}" data-sprint-icon="${escapeAttribute(option)}" aria-label="${escapeAttribute(option)} sprint icon">${icon(option)}</button>`
            )
            .join('')}
        </div>
      </div>
      <div class="mkb-sprint-menu-section">
        <div class="mkb-sprint-menu-label">Color</div>
        <div class="mkb-sprint-colors" aria-label="Sprint color">
          ${defaultSwatch}
          ${sprintColors
            .map(
              (option) =>
                `<button type="button" class="btn mkb-sprint-color ${sprint.color === option.id ? 'is-selected' : ''}" style="--mkb-swatch-color: ${escapeAttribute(option.value)};" data-action="select-sprint-color" data-sprint-index="${sprintIndex}" data-sprint-color="${escapeAttribute(option.id)}" aria-label="${escapeAttribute(option.id)} sprint color"></button>`
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function getSprintColorValue(colorId) {
  return sprintColors.find((option) => option.id === colorId)?.value || '';
}

function getTagColorValue(colorId) {
  return sprintColors.find((option) => option.id === colorId)?.value || '';
}

function renderList(list, sprintIndex, listIndex) {
  const listPath = `${sprintIndex}:${listIndex}`;
  const isEditing = state.editingList === listPath;

  return `
    <section class="card mkb-list" data-list-path="${listPath}">
      <header class="card-header bg-transparent border-0 mkb-list-header" draggable="${isEditing ? 'false' : 'true'}" data-drag-list="${listPath}">
        ${
          isEditing
            ? `<h2 class="mkb-list-title mkb-list-title-input" data-list-title-input="${listPath}" contenteditable="plaintext-only" role="textbox" spellcheck="true" aria-label="List title">${escapeHtml(list.title)}</h2>`
            : `<h2 class="mkb-list-title"><span class="mkb-list-title-text" data-edit-list-title="${listPath}" title="Double-click to rename list">${escapeHtml(list.title)}</span></h2>`
        }
        <button type="button" class="btn btn-sm mkb-list-add-card" data-action="add-card" data-list-path="${listPath}" aria-label="Add card">${icon('add')}</button>
      </header>
      <div class="mkb-card-stack" data-card-stack="${listPath}">
        ${list.cards.map((card, cardIndex) => renderCard(card, sprintIndex, listIndex, cardIndex)).join('')}
      </div>
    </section>
  `;
}

function renderCard(card, sprintIndex, listIndex, cardIndex) {
  const metadata = getCardMetadata(card)?.values || {};
  const checked = card.check !== ' ';
  const cardPath = `${sprintIndex}:${listIndex}:${cardIndex}`;
  const isEditing = state.editingCard === cardPath;

  return `
    <article class="card mkb-card ${checked ? 'is-complete' : ''} ${isEditing ? 'is-editing' : ''}" draggable="${isEditing ? 'false' : 'true'}" data-card-path="${cardPath}">
      <div class="card-body mkb-card-main">
        <button type="button" class="btn mkb-checkbox ${checked ? 'is-checked' : ''}" data-action="toggle-card" data-card-path="${cardPath}" aria-label="Toggle card">${icon(checked ? 'check-circle' : 'circle')}</button>
        ${isEditing ? renderCardTitleEditor(card, cardPath) : renderCardTitle(card, cardPath)}
        <div class="dropdown mkb-card-actions">
          <button type="button" class="btn btn-sm dropdown-toggle mkb-card-menu" data-bs-toggle="dropdown" data-bs-display="static" data-bs-auto-close="outside" data-card-menu-toggle data-card-path="${cardPath}" aria-label="Card actions" aria-expanded="false">${icon('more-horizontal')}</button>
          ${renderCardMenu(card, cardPath)}
        </div>
      </div>
      ${renderCardFooter(card, metadata, cardPath)}
    </article>
  `;
}

function renderCardMenu(card, cardPath) {
  const allTags = getBoardTags();
  return `
    <div class="dropdown-menu dropdown-menu-end mkb-card-menu-popover" role="menu">
      ${
        allTags.length
          ? `<div class="dropdown-header mkb-card-menu-header">
              ${icon('hash', 'mkb-menu-icon mkb-menu-hash-icon')}
              <span>Tags</span>
            </div>
            <div class="mkb-card-tag-list">
              ${getSortedCardTags(card)
                .map(
                  ({ tag, tagKey, isAssigned }) =>
                    `<button type="button" class="dropdown-item mkb-card-tag-toggle ${isAssigned ? 'is-selected' : ''}" data-action="toggle-card-tag" data-card-path="${escapeAttribute(cardPath)}" data-tag="${escapeAttribute(tag)}" role="menuitemcheckbox" aria-checked="${isAssigned}">
                      ${isAssigned ? icon('check', 'mkb-menu-icon') : '<span class="mkb-menu-icon"></span>'}
                      <span>${escapeHtml(formatTag(tagKey))}</span>
                    </button>`
                )
                .join('')}
            </div>
            <hr class="dropdown-divider">`
          : ''
      }
      <button type="button" class="dropdown-item mkb-card-menu-item" data-action="delete-card" data-card-path="${cardPath}" role="menuitem">${icon('trash', 'mkb-menu-icon')}<span>Delete card</span></button>
    </div>
  `;
}

function renderCardTitle(card, cardPath) {
  return `<div class="mkb-card-content" data-edit-card-title="${escapeAttribute(cardPath)}" title="Edit card text">${renderInlineMarkdown(card.title)}</div>`;
}

function renderCardTitleEditor(card, cardPath) {
  return `
    <div class="mkb-card-editor" data-card-editor="${escapeAttribute(cardPath)}">
      <div class="mkb-card-title-input" data-card-edit-input="${escapeAttribute(cardPath)}" data-placeholder="Card text #tag" contenteditable="plaintext-only" role="textbox" aria-multiline="true" spellcheck="true">${escapeHtml(card.title)}</div>
    </div>
  `;
}

function renderCardFooter(card, metadata, cardPath) {
  const renderedMetadata = renderMetadata(metadata);
  if (!card.planLink && !card.tags.length && !renderedMetadata) return '';
  const footerClass = card.tags.length ? 'mkb-card-footer' : 'mkb-card-footer is-tagless';
  return `<div class="${footerClass}">${renderTags(card.tags, cardPath)}${renderPlanLink(card.planLink)}${renderedMetadata}</div>`;
}

function renderPlanLink(target) {
  if (!target) return '';
  return `<div class="mkb-card-plan"><a class="mkb-plan-link" href="#" data-open-link="${escapeAttribute(target)}">plan</a></div>`;
}

function renderTags(tags, cardPath) {
  if (!tags.length) return '';
  return `<div class="mkb-tags">${tags.map((tag) => renderTag(tag, cardPath)).join('')}</div>`;
}

function renderTag(tag, cardPath) {
  const tagKey = normalizeTagKey(tag);
  const colorId = state.board.tagColors[tagKey] || '';
  const color = getTagColorValue(colorId);
  return `
    <span class="dropdown mkb-tag-wrap">
      <button type="button" class="btn btn-sm badge rounded-pill dropdown-toggle mkb-tag" ${color ? `style="--mkb-tag-color: ${escapeAttribute(color)};"` : ''} data-bs-toggle="dropdown" data-bs-auto-close="outside" data-bs-boundary="viewport" data-bs-offset="0,5" data-tag="${escapeAttribute(tagKey)}" aria-label="Set ${escapeAttribute(formatTag(tagKey))} color" aria-expanded="false">${escapeHtml(formatTag(tagKey))}</button>
      ${renderTagColorMenu(tagKey)}
    </span>
  `;
}

function renderTagColorMenu(tagKey) {
  const selectedColor = state.board.tagColors[tagKey] || '';
  const defaultSwatch = `<button type="button" class="btn mkb-tag-color is-default ${!selectedColor ? 'is-selected' : ''}" data-action="select-tag-color" data-tag="${escapeAttribute(tagKey)}" data-tag-color="" aria-label="Default tag color"></button>`;
  return `
    <div class="dropdown-menu mkb-tag-color-menu">
      ${defaultSwatch}
      ${sprintColors
        .map(
          (option) =>
            `<button type="button" class="btn mkb-tag-color ${selectedColor === option.id ? 'is-selected' : ''}" style="--mkb-swatch-color: ${escapeAttribute(option.value)};" data-action="select-tag-color" data-tag="${escapeAttribute(tagKey)}" data-tag-color="${escapeAttribute(option.id)}" aria-label="${escapeAttribute(option.id)} tag color"></button>`
        )
        .join('')}
    </div>
  `;
}

function renderMetadata(values) {
  const keys = state.cardFooterMetadataKeys.filter((key) => values[key] !== undefined);
  if (!keys.length) return '';

  return `<dl class="mkb-metadata">${keys
    .map((key) => {
      const value = Array.isArray(values[key]) ? values[key].join(', ') : String(values[key]);
      return `<div data-meta-key="${escapeAttribute(key)}" data-meta-value="${escapeAttribute(value)}"><dt>${escapeHtml(key)}</dt><dd>${escapeHtml(value)}</dd></div>`;
    })
    .join('')}</dl>`;
}

function bindEvents() {
  app.querySelectorAll('[data-action]').forEach((element) => element.addEventListener('click', handleAction));
  app.removeEventListener('click', handleAppClick);
  app.addEventListener('click', handleAppClick);
  window.removeEventListener('keydown', handleKeyDown);
  window.addEventListener('keydown', handleKeyDown);
  app.querySelectorAll('[data-edit-card-title]').forEach((element) => {
    element.addEventListener('click', handleCardTitleEditRequest);
    element.addEventListener('dblclick', handleCardTitleEditRequest);
  });
  app.querySelectorAll('[data-edit-list-title]').forEach((element) => {
    element.addEventListener('dblclick', handleListTitleEditRequest);
  });
  app.querySelectorAll('[data-card-edit-input]').forEach((element) => {
    element.addEventListener('keydown', handleCardTitleInputKeyDown);
  });
  app.querySelectorAll('[data-list-title-input]').forEach((element) => {
    element.addEventListener('keydown', handleListTitleInputKeyDown);
  });
  app.querySelectorAll('[data-sprint-title-input]').forEach((element) => {
    element.addEventListener('keydown', handleSprintTitleInputKeyDown);
  });
  app.querySelectorAll('[data-sprint-dropdown]').forEach((element) => {
    element.addEventListener('hide.bs.dropdown', handleSprintDropdownHide);
  });
  app.querySelectorAll('[data-card-menu-toggle]').forEach((element) => {
    element.addEventListener('show.bs.dropdown', handleCardDropdownShow);
    element.addEventListener('shown.bs.dropdown', handleCardDropdownShown);
    element.addEventListener('hide.bs.dropdown', handleCardDropdownHide);
  });
  app.querySelectorAll('[data-open-link]').forEach((element) => {
    element.addEventListener('click', (event) => {
      event.preventDefault();
      vscode.postMessage({ type: 'openLink', target: element.dataset.openLink });
    });
  });
  app.querySelectorAll('[draggable="true"]').forEach((element) => {
    element.addEventListener('dragstart', handleDragStart);
    element.addEventListener('dragend', handleDragEnd);
  });
  app.querySelectorAll('[data-card-path], [data-card-stack], [data-list-path], [data-list-rail]').forEach((element) => {
    element.addEventListener('dragover', handleDragOver);
    element.addEventListener('drop', handleDrop);
  });
}

function initializeBootstrapDropdowns() {
  const Dropdown = window.bootstrap?.Dropdown;
  if (!Dropdown) return;

  app.querySelectorAll('[data-bs-toggle="dropdown"]').forEach((toggle) => {
    Dropdown.getOrCreateInstance(toggle, {
      autoClose: getBootstrapAutoCloseValue(toggle),
      boundary: 'viewport',
      popperConfig(defaultConfig) {
        return {
          ...defaultConfig,
          strategy: 'fixed',
          modifiers: [
            ...(defaultConfig.modifiers || []),
            { name: 'flip', options: { boundary: 'viewport', padding: 8 } },
            { name: 'preventOverflow', options: { boundary: 'viewport', padding: 8 } },
          ],
        };
      },
    });
  });
}

function getBootstrapAutoCloseValue(toggle) {
  const value = toggle.getAttribute('data-bs-auto-close');
  if (value === 'false') return false;
  if (value === 'inside' || value === 'outside') return value;
  return true;
}

function handleAction(event) {
  const target = event.currentTarget;
  const action = target.dataset.action;
  commitCardTitleEditIfOutside(target, { renderAfter: false });
  commitListTitleEditIfOutside(target, { renderAfter: false });

  if (action === 'open-source') vscode.postMessage({ type: 'openSource' });
  else if (action === 'reload') vscode.postMessage({ type: 'reload' });
  else if (action === 'toggle-sprint') {
    const sprint = state.board.sprints[Number(target.closest('[data-sprint-index]').dataset.sprintIndex)];
    if (state.collapsedSprints.has(sprint.id)) state.collapsedSprints.delete(sprint.id);
    else state.collapsedSprints.add(sprint.id);
    render(captureScrollSnapshot());
  } else if (action === 'select-sprint-color') {
    event.stopPropagation();
    commitSprintTitleInput(target.closest('.mkb-sprint-menu'), { renderAfter: false, persist: false });
    const sprint = state.board.sprints[Number(target.dataset.sprintIndex)];
    if (!sprint) return;
    sprint.color = target.dataset.sprintColor || '';
    refreshSprintDropdownDom(Number(target.dataset.sprintIndex));
    persistBoard({ suppressSavedRender: true });
  } else if (action === 'select-sprint-icon') {
    event.stopPropagation();
    commitSprintTitleInput(target.closest('.mkb-sprint-menu'), { renderAfter: false, persist: false });
    const sprint = state.board.sprints[Number(target.dataset.sprintIndex)];
    if (!sprint) return;
    const selectedIcon = target.dataset.sprintIcon || '';
    sprint.icon = sprint.icon === selectedIcon ? '' : selectedIcon;
    refreshSprintDropdownDom(Number(target.dataset.sprintIndex));
    persistBoard({ suppressSavedRender: true });
  } else if (action === 'toggle-card') {
    const card = getCard(target.dataset.cardPath);
    card.check = card.check === ' ' ? 'x' : ' ';
    saveAndRender();
  } else if (action === 'toggle-card-tag') {
    event.stopPropagation();
    toggleCardTag(target.dataset.cardPath, target.dataset.tag);
    saveAndRender();
  } else if (action === 'select-tag-color') {
    event.stopPropagation();
    const tagKey = normalizeTagKey(target.dataset.tag);
    const colorId = target.dataset.tagColor || '';
    if (!tagKey) return;
    if (colorId) state.board.tagColors[tagKey] = colorId;
    else delete state.board.tagColors[tagKey];
    saveAndRender();
  } else if (action === 'delete-card') {
    event.stopPropagation();
    const [sprintIndex, listIndex, cardIndex] = parsePath(target.dataset.cardPath);
    state.board.sprints[sprintIndex].lists[listIndex].cards.splice(cardIndex, 1);
    if (state.editingCard === target.dataset.cardPath) state.editingCard = null;
    saveAndRender();
  } else if (action === 'add-card') {
    event.stopPropagation();
    const [sprintIndex, listIndex] = parsePath(target.dataset.listPath);
    state.board.sprints[sprintIndex].lists[listIndex].cards.unshift(makeCard(' ', ['']));
    state.editingCard = `${sprintIndex}:${listIndex}:0`;
    hideBootstrapDropdowns();
    saveAndRender();
  }
}

function handleCardTitleEditRequest(event) {
  if (event.target instanceof Element && event.target.closest('a')) return;
  event.preventDefault();
  event.stopPropagation();
  startCardTitleEdit(event.currentTarget.dataset.editCardTitle);
}

function startCardTitleEdit(cardPath) {
  if (!cardPath || state.editingCard === cardPath) return;
  const hadActiveEdit = Boolean(state.editingCard);
  if (hadActiveEdit) commitCardTitleEdit({ renderAfter: false });
  hideBootstrapDropdowns();
  state.editingCard = cardPath;
  if (hadActiveEdit) saveAndRender();
  else render(captureScrollSnapshot());
}

function commitCardTitleEdit({ renderAfter = true } = {}) {
  const cardPath = state.editingCard;
  const editor = cardPath ? app.querySelector(`[data-card-editor="${cardPath}"]`) : null;
  const input = editor?.querySelector('[data-card-edit-input]');
  if (!cardPath || !input) return;

  const card = getCard(cardPath);
  if (!card) return;

  card.title = trimBlankLines(getCardTitleInputValue(input));
  card.contentLines = serializeCardContentLines(card);
  state.editingCard = null;
  if (renderAfter) saveAndRender();
  else persistBoard();
}

function commitCardTitleEditIfOutside(target, options) {
  if (!state.editingCard || !(target instanceof Element)) return false;
  const editingCard = app.querySelector(`[data-card-path="${state.editingCard}"]`);
  if (editingCard?.contains(target)) return false;
  commitCardTitleEdit(options);
  return true;
}

function handleListTitleEditRequest(event) {
  event.preventDefault();
  event.stopPropagation();
  startListTitleEdit(event.currentTarget.dataset.editListTitle);
}

function startListTitleEdit(listPath) {
  if (!listPath || state.editingList === listPath) return;
  if (state.editingCard) commitCardTitleEdit({ renderAfter: false });
  if (state.editingList) commitListTitleEdit({ renderAfter: false });
  hideBootstrapDropdowns();
  state.editingList = listPath;
  render(captureScrollSnapshot());
}

function commitListTitleEdit({ renderAfter = true } = {}) {
  const listPath = state.editingList;
  const input = listPath ? app.querySelector(`[data-list-title-input="${listPath}"]`) : null;
  if (!listPath || !input) return false;

  const [sprintIndex, listIndex] = parsePath(listPath);
  const list = state.board.sprints[sprintIndex]?.lists[listIndex];
  if (!list) return false;

  const title = getListTitleInputValue(input).trim();
  state.editingList = null;
  if (!title || title === list.title) {
    if (renderAfter) render(captureScrollSnapshot());
    return false;
  }

  list.title = title;
  if (renderAfter) saveAndRender();
  else persistBoard();
  return true;
}

function commitListTitleEditIfOutside(target, options) {
  if (!state.editingList || !(target instanceof Element)) return false;
  const editingList = app.querySelector(`[data-list-path="${state.editingList}"]`);
  if (editingList?.contains(target)) return false;
  commitListTitleEdit(options);
  return true;
}

function focusEditingCard() {
  if (!state.editingCard) return;
  const input = app.querySelector(`[data-card-edit-input="${state.editingCard}"]`);
  if (!input) return;

  window.requestAnimationFrame(() => {
    input.focus();
    moveCursorToEnd(input);
  });
}

function focusEditingList() {
  if (!state.editingList) return;
  const input = app.querySelector(`[data-list-title-input="${state.editingList}"]`);
  if (!input) return;

  window.requestAnimationFrame(() => {
    input.focus();
    moveCursorToEnd(input);
  });
}

function getCardTitleInputValue(input) {
  return String(input.innerText || input.textContent || '').replace(/\u00a0/g, ' ');
}

function getListTitleInputValue(input) {
  return String(input.innerText || input.textContent || '').replace(/\u00a0/g, ' ');
}

function moveCursorToEnd(element) {
  const selection = window.getSelection();
  if (!selection) return;

  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}

function handleCardTitleInputKeyDown(event) {
  event.stopPropagation();
  if (event.key === 'Enter' && event.metaKey) {
    event.preventDefault();
    commitCardTitleEdit();
    return;
  }

  if (event.key === 'Escape') {
    state.editingCard = null;
    render(captureScrollSnapshot());
  }
}

function handleListTitleInputKeyDown(event) {
  event.stopPropagation();
  if (event.key === 'Enter') {
    event.preventDefault();
    commitListTitleEdit();
  } else if (event.key === 'Escape') {
    event.preventDefault();
    state.editingList = null;
    render(captureScrollSnapshot());
  }
}

function toggleCardTag(cardPath, tag) {
  const card = getCard(cardPath);
  if (!card) return;

  const tagKey = normalizeTagKey(tag);
  if (!tagKey) return;

  const index = card.tags.findIndex((existingTag) => normalizeTagKey(existingTag) === tagKey);
  if (index >= 0) card.tags.splice(index, 1);
  else card.tags.push(formatTag(tagKey));
  card.contentLines = serializeCardContentLines(card);
}

function refreshSprintDropdownDom(sprintIndex) {
  const sprint = state.board.sprints[sprintIndex];
  const sprintElement = app.querySelector(`[data-sprint-index="${sprintIndex}"]`);
  if (!sprint || !sprintElement) return;

  const color = getSprintColorValue(sprint.color);
  if (color) sprintElement.style.setProperty('--mkb-sprint-color', color);
  else sprintElement.style.removeProperty('--mkb-sprint-color');

  const titleButton = sprintElement.querySelector(`[data-sprint-dropdown="${sprintIndex}"]`);
  if (titleButton) {
    titleButton.innerHTML = `${sprint.icon ? icon(sprint.icon, 'mkb-sprint-title-icon') : ''}<span>${escapeHtml(sprint.title)}</span>`;
  }

  sprintElement.querySelectorAll('.mkb-sprint-icon-option').forEach((button) => {
    button.classList.toggle('is-selected', button.dataset.sprintIcon === sprint.icon);
  });

  sprintElement.querySelectorAll('.mkb-sprint-color').forEach((button) => {
    button.classList.toggle('is-selected', (button.dataset.sprintColor || '') === (sprint.color || ''));
  });
}

function commitSprintTitleInput(menu, { renderAfter = true, persist = true } = {}) {
  const input = menu?.querySelector('[data-sprint-title-input]');
  if (!input) return false;
  const sprint = state.board.sprints[Number(input.dataset.sprintTitleInput)];
  if (!sprint) return false;
  const title = String(input.value || '').trim();
  if (!title || title === sprint.title) return false;
  sprint.title = title;
  if (renderAfter) saveAndRender();
  else if (persist) persistBoard();
  return true;
}

function handleSprintDropdownHide(event) {
  const toggle = event.currentTarget;
  if (toggle.dataset.skipSprintCommit === 'true') {
    delete toggle.dataset.skipSprintCommit;
    return;
  }

  const menu = toggle.closest('.mkb-sprint-title-wrap')?.querySelector('.mkb-sprint-menu');
  commitSprintTitleInput(menu, { renderAfter: false });
}

function handleCardDropdownShow(event) {
  const menu = getCardDropdownMenu(event.currentTarget);
  if (menu) clearCardDropdownPosition(menu);
  window.requestAnimationFrame(() => positionCardDropdown(event.currentTarget));
}

function handleCardDropdownShown(event) {
  positionCardDropdown(event.currentTarget);
}

function handleCardDropdownHide(event) {
  const menu = getCardDropdownMenu(event.currentTarget);
  if (menu) clearCardDropdownPosition(menu);
}

function getCardDropdownMenu(toggle) {
  return toggle?.closest?.('.mkb-card-actions')?.querySelector('.mkb-card-menu-popover') || null;
}

function clearCardDropdownPosition(menu) {
  menu.style.position = '';
  menu.style.inset = '';
  menu.style.top = '';
  menu.style.right = '';
  menu.style.bottom = '';
  menu.style.left = '';
  menu.style.margin = '';
  menu.style.maxHeight = '';
  menu.style.transform = '';
}

function positionCardDropdown(toggle) {
  const menu = getCardDropdownMenu(toggle);
  if (!menu || !menu.classList.contains('show')) return;

  const gap = 6;
  const padding = 8;
  const maxHeight = Math.max(120, window.innerHeight - padding * 2);
  const toggleRect = toggle.getBoundingClientRect();

  menu.style.position = 'fixed';
  menu.style.inset = 'auto';
  menu.style.right = 'auto';
  menu.style.bottom = 'auto';
  menu.style.margin = '0';
  menu.style.maxHeight = `${maxHeight}px`;
  menu.style.transform = 'none';

  const menuRect = menu.getBoundingClientRect();
  const menuWidth = menuRect.width;
  const menuHeight = Math.min(menuRect.height, maxHeight);
  const maxLeft = Math.max(padding, window.innerWidth - menuWidth - padding);
  let left = toggleRect.right - menuWidth;
  let top = toggleRect.bottom + gap;

  left = Math.min(Math.max(padding, left), maxLeft);

  if (top + menuHeight > window.innerHeight - padding) {
    const topAbove = toggleRect.top - gap - menuHeight;
    top = topAbove >= padding ? topAbove : Math.max(padding, window.innerHeight - menuHeight - padding);
  }

  menu.style.left = `${Math.round(left)}px`;
  menu.style.top = `${Math.round(top)}px`;
}

function handleSprintTitleInputKeyDown(event) {
  event.stopPropagation();
  if (event.key === 'Enter') {
    event.preventDefault();
    commitSprintTitleInput(event.currentTarget.closest('.mkb-sprint-menu'), { renderAfter: false });
    hideBootstrapDropdownForElement(event.currentTarget);
  } else if (event.key === 'Escape') {
    event.preventDefault();
    const toggle = getBootstrapDropdownToggle(event.currentTarget);
    if (toggle) toggle.dataset.skipSprintCommit = 'true';
    hideBootstrapDropdownForElement(event.currentTarget);
  }
}

function handleAppClick(event) {
  if (commitCardTitleEditIfOutside(event.target, { renderAfter: true })) {
    return;
  }

  if (commitListTitleEditIfOutside(event.target, { renderAfter: true })) {
    return;
  }

  if (event.target instanceof Element && event.target.closest('.dropdown-menu, .dropdown-toggle')) return;
}

function handleKeyDown(event) {
  if (event.key === 'Escape') {
    if (state.editingList) {
      state.editingList = null;
      render(captureScrollSnapshot());
    }
    hideBootstrapDropdowns();
  }
}

function getBootstrapDropdownToggle(element) {
  return element?.closest?.('.dropdown')?.querySelector('[data-bs-toggle="dropdown"]') || null;
}

function hideBootstrapDropdownForElement(element) {
  const toggle = getBootstrapDropdownToggle(element);
  if (!toggle) return;
  const Dropdown = window.bootstrap?.Dropdown;
  if (Dropdown) Dropdown.getOrCreateInstance(toggle).hide();
  else toggle.click();
}

function hideBootstrapDropdowns() {
  app.querySelectorAll('[data-bs-toggle="dropdown"][aria-expanded="true"]').forEach((toggle) => {
    const Dropdown = window.bootstrap?.Dropdown;
    if (Dropdown) Dropdown.getOrCreateInstance(toggle).hide();
    else toggle.click();
  });
}

function handleDragStart(event) {
  const cardPath = event.currentTarget.dataset.cardPath;
  const listPath = event.currentTarget.dataset.dragList;
  if (
    listPath &&
    event.target instanceof Element &&
    event.target.closest('button, [data-edit-list-title], [contenteditable="true"]')
  ) {
    event.preventDefault();
    return;
  }

  const payload = cardPath ? { type: 'card', path: parsePath(cardPath) } : { type: 'list', path: parsePath(listPath) };
  const previewElement = payload.type === 'list' ? event.currentTarget.closest('[data-list-path]') || event.currentTarget : event.currentTarget;
  const previewRect = previewElement.getBoundingClientRect();

  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('application/json', JSON.stringify(payload));
  state.drag = {
    ...payload,
    previewHeight: Math.max(1, Math.round(previewRect.height)),
    previewWidth: Math.max(1, Math.round(previewRect.width)),
  };
  event.currentTarget.classList.add('is-dragging');
}

function handleDragEnd(event) {
  event.currentTarget.classList.remove('is-dragging');
  state.drag = null;
  clearDropPreview();
}

function handleDragOver(event) {
  if (event.dataTransfer.types.includes('application/json')) {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = 'move';
    if (state.drag?.type === 'card') {
      updateCardDropPreview(event);
    } else if (state.drag?.type === 'list') {
      updateListDropPreview(event);
    }
  }
}

function handleDrop(event) {
  event.preventDefault();
  event.stopPropagation();
  let payload;
  try {
    payload = JSON.parse(event.dataTransfer.getData('application/json'));
  } catch {
    return;
  }

  if (payload.type === 'card') dropCard(payload.path, event.currentTarget);
  if (payload.type === 'list') dropList(payload.path, event.currentTarget);
  state.drag = null;
  clearDropPreview();
}

function dropCard(sourcePath, targetElement) {
  const preview = app.querySelector('.mkb-card-placeholder');
  if (preview?.dataset.dropPath) {
    const targetPath = parsePath(preview.dataset.dropPath);
    clearDropPreview();
    moveCard(sourcePath, targetPath);
    saveAndRender();
    return;
  }

  const cardTarget = targetElement.closest('[data-card-path]');
  const stackTarget = targetElement.closest('[data-card-stack]');
  let targetPath;

  if (cardTarget) targetPath = parsePath(cardTarget.dataset.cardPath);
  else if (stackTarget) {
    const [sprintIndex, listIndex] = parsePath(stackTarget.dataset.cardStack);
    targetPath = [sprintIndex, listIndex, state.board.sprints[sprintIndex].lists[listIndex].cards.length];
  } else return;

  moveCard(sourcePath, targetPath);
  saveAndRender();
}

function updateCardDropPreview(event) {
  const insertion = getCardInsertion(event);
  if (!insertion) {
    clearDropPreview();
    return;
  }

  if (isNoopCardInsertion(state.drag.path, insertion.path)) {
    clearDropPreview();
    return;
  }

  const dropPath = insertion.path.join(':');
  const existing = app.querySelector('.mkb-card-placeholder');
  if (existing?.dataset.dropPath === dropPath) {
    return;
  }

  clearDropPreview();

  const placeholder = document.createElement('div');
  placeholder.className = 'mkb-card-placeholder';
  placeholder.dataset.dropPath = dropPath;
  placeholder.style.height = '0px';
  placeholder.style.width = `${state.drag.previewWidth}px`;

  insertion.stack.insertBefore(placeholder, insertion.beforeElement);
  window.requestAnimationFrame(() => {
    placeholder.style.height = `${state.drag.previewHeight}px`;
  });
}

function getCardInsertion(event) {
  const target = event.target instanceof Element ? event.target : event.currentTarget;
  const stack = getTargetCardStack(target, event.currentTarget);
  if (!stack) return null;

  const [sprintIndex, listIndex] = parsePath(stack.dataset.cardStack);
  const list = state.board.sprints[sprintIndex]?.lists[listIndex];
  if (!list) return null;

  const sourcePathText = state.drag?.path?.join(':');
  const cards = Array.from(stack.children).filter((child) => {
    return child.classList.contains('mkb-card') && child.dataset.cardPath !== sourcePathText;
  });

  let targetIndex = list.cards.length;
  let beforeElement = null;

  for (const card of cards) {
    const rect = card.getBoundingClientRect();
    if (event.clientY < rect.top + rect.height / 2) {
      targetIndex = parsePath(card.dataset.cardPath)[2];
      beforeElement = card;
      break;
    }
  }

  return {
    stack,
    beforeElement,
    path: [sprintIndex, listIndex, targetIndex],
  };
}

function getTargetCardStack(target, currentTarget) {
  const stack = target.closest('[data-card-stack]') || currentTarget.closest('[data-card-stack]');
  if (stack) return stack;

  const list = target.closest('[data-list-path]') || currentTarget.closest('[data-list-path]');
  return list?.querySelector('[data-card-stack]') || null;
}

function isNoopCardInsertion(sourcePath, targetPath) {
  if (!sourcePath || sourcePath[0] !== targetPath[0] || sourcePath[1] !== targetPath[1]) {
    return false;
  }

  let adjustedTargetIndex = targetPath[2];
  if (sourcePath[2] < adjustedTargetIndex) adjustedTargetIndex--;
  return adjustedTargetIndex === sourcePath[2];
}

function clearDropPreview() {
  app
    .querySelectorAll('.mkb-card-placeholder, .mkb-list-placeholder')
    .forEach((element) => element.remove());
}

function dropList(sourcePath, targetElement) {
  const preview = app.querySelector('.mkb-list-placeholder');
  if (preview?.dataset.dropPath) {
    const targetPath = parsePath(preview.dataset.dropPath);
    clearDropPreview();
    moveList(sourcePath, targetPath);
    saveAndRender();
    return;
  }

  const listTarget = targetElement.closest('[data-list-path]');
  const railTarget = targetElement.closest('[data-list-rail]');
  let targetPath;

  if (listTarget) targetPath = parsePath(listTarget.dataset.listPath);
  else if (railTarget) {
    const sprintIndex = Number(railTarget.dataset.listRail);
    targetPath = [sprintIndex, state.board.sprints[sprintIndex].lists.length];
  } else return;

  moveList(sourcePath, targetPath);
  saveAndRender();
}

function updateListDropPreview(event) {
  const insertion = getListInsertion(event);
  if (!insertion) {
    clearDropPreview();
    return;
  }

  if (isNoopListInsertion(state.drag.path, insertion.path)) {
    clearDropPreview();
    return;
  }

  const dropPath = insertion.path.join(':');
  const existing = app.querySelector('.mkb-list-placeholder');
  if (existing?.dataset.dropPath === dropPath) {
    return;
  }

  clearDropPreview();

  const placeholder = document.createElement('div');
  placeholder.className = 'mkb-list-placeholder';
  placeholder.dataset.dropPath = dropPath;
  placeholder.style.width = '0px';
  placeholder.style.height = `${state.drag.previewHeight}px`;
  placeholder.style.flexBasis = '0px';

  insertion.rail.insertBefore(placeholder, insertion.beforeElement);
  window.requestAnimationFrame(() => {
    placeholder.style.width = `${state.drag.previewWidth}px`;
    placeholder.style.flexBasis = `${state.drag.previewWidth}px`;
  });
}

function getListInsertion(event) {
  const target = event.target instanceof Element ? event.target : event.currentTarget;
  const rail = getTargetListRail(target, event.currentTarget);
  if (!rail) return null;

  const sprintIndex = Number(rail.dataset.listRail);
  const sprint = state.board.sprints[sprintIndex];
  if (!sprint) return null;

  const sourcePathText = state.drag?.path?.join(':');
  const lists = Array.from(rail.children).filter((child) => {
    return child.classList.contains('mkb-list') && child.dataset.listPath !== sourcePathText;
  });

  let targetIndex = sprint.lists.length;
  let beforeElement = null;

  for (const list of lists) {
    const rect = list.getBoundingClientRect();
    if (event.clientX < rect.left + rect.width / 2) {
      targetIndex = parsePath(list.dataset.listPath)[1];
      beforeElement = list;
      break;
    }
  }

  return {
    rail,
    beforeElement,
    path: [sprintIndex, targetIndex],
  };
}

function getTargetListRail(target, currentTarget) {
  const rail = target.closest('[data-list-rail]') || currentTarget.closest('[data-list-rail]');
  if (rail) return rail;

  const list = target.closest('[data-list-path]') || currentTarget.closest('[data-list-path]');
  return list?.closest('[data-list-rail]') || null;
}

function isNoopListInsertion(sourcePath, targetPath) {
  if (!sourcePath || sourcePath[0] !== targetPath[0]) {
    return false;
  }

  let adjustedTargetIndex = targetPath[1];
  if (sourcePath[1] < adjustedTargetIndex) adjustedTargetIndex--;
  return adjustedTargetIndex === sourcePath[1];
}

function moveCard(sourcePath, targetPath) {
  const sourceList = state.board.sprints[sourcePath[0]]?.lists[sourcePath[1]];
  const targetList = state.board.sprints[targetPath[0]]?.lists[targetPath[1]];
  if (!sourceList || !targetList) return;

  const [card] = sourceList.cards.splice(sourcePath[2], 1);
  if (!card) return;

  let targetIndex = targetPath[2] ?? targetList.cards.length;
  if (sourceList === targetList && sourcePath[2] < targetIndex) targetIndex--;
  targetList.cards.splice(targetIndex, 0, card);
}

function moveList(sourcePath, targetPath) {
  const sourceSprint = state.board.sprints[sourcePath[0]];
  const targetSprint = state.board.sprints[targetPath[0]];
  if (!sourceSprint || !targetSprint) return;

  const [list] = sourceSprint.lists.splice(sourcePath[1], 1);
  if (!list) return;

  let targetIndex = targetPath[1] ?? targetSprint.lists.length;
  if (sourceSprint === targetSprint && sourcePath[1] < targetIndex) targetIndex--;
  targetSprint.lists.splice(targetIndex, 0, list);
}

function saveAndRender() {
  const scrollSnapshot = captureScrollSnapshot();
  persistBoard();
  render(scrollSnapshot);
}

function persistBoard({ suppressSavedRender = false } = {}) {
  refreshIds(state.board);
  state.text = serializeBoard(state.board);
  if (suppressSavedRender) state.suppressNextSavedRender = true;
  window.clearTimeout(state.saveTimer);
  state.saveTimer = window.setTimeout(() => vscode.postMessage({ type: 'save', text: state.text }), 80);
}

function getCard(pathValue) {
  const [sprintIndex, listIndex, cardIndex] = parsePath(pathValue);
  return state.board.sprints[sprintIndex]?.lists[listIndex]?.cards[cardIndex] || null;
}

function parsePath(value) {
  return String(value).split(':').map(Number);
}

function refreshIds(board) {
  board.sprints.forEach((sprint, sprintIndex) => {
    sprint.id = `sprint-${sprintIndex}-${hashText(sprint.title)}`;
    sprint.lists.forEach((list, listIndex) => {
      list.id = `list-${sprintIndex}-${listIndex}-${hashText(list.title)}`;
      list.cards.forEach((card, cardIndex) => {
        card.id = `card-${sprintIndex}-${listIndex}-${cardIndex}-${hashText(serializeCardText(card))}`;
      });
    });
  });
}

function getCardMetadata(card) {
  if (!card.planLink) return null;
  const key = normalizeLinkKey(card.planLink);
  if (state.planMetadata[key]) return state.planMetadata[key];
  return null;
}

function extractTags(text) {
  return Array.from(new Set((text.match(/(^|\s)(#[A-Za-z0-9/_-]+)/g) || []).map((value) => value.trim())));
}

function getBoardTags() {
  const tags = new Map();
  state.board.sprints.forEach((sprint) => {
    sprint.lists.forEach((list) => {
      list.cards.forEach((card) => {
        card.tags.forEach((tag) => {
          const tagKey = normalizeTagKey(tag);
          if (tagKey && !tags.has(tagKey)) tags.set(tagKey, formatTag(tagKey));
        });
      });
    });
  });
  return Array.from(tags.values()).sort((first, second) => normalizeTagKey(first).localeCompare(normalizeTagKey(second)));
}

function getSortedCardTags(card) {
  const cardTagKeys = new Set(card.tags.map(normalizeTagKey));
  return getBoardTags()
    .map((tag) => ({ tag, tagKey: normalizeTagKey(tag), isAssigned: cardTagKeys.has(normalizeTagKey(tag)) }))
    .sort((first, second) => {
      if (first.isAssigned !== second.isAssigned) return first.isAssigned ? -1 : 1;
      return first.tagKey.localeCompare(second.tagKey);
    });
}

function normalizeTagKey(tag) {
  return String(tag || '')
    .trim()
    .replace(/^#/, '')
    .toLowerCase();
}

function formatTag(tagKey) {
  const cleanKey = normalizeTagKey(tagKey);
  return cleanKey ? `#${cleanKey}` : '';
}

function renderInlineMarkdown(markdown) {
  let html = escapeHtml(markdown);
  html = html.replace(/!?\[([^\]]*)\]\(([^)]+)\)/g, (_match, label, target) => {
    return `<a href="#" data-open-link="${escapeAttribute(target)}">${escapeHtml(label || target)}</a>`;
  });
  html = html.replace(/(^|\s)(#[A-Za-z0-9/_-]+)/g, (_match, prefix, tag) => {
    const color = getTagColorValue(state.board.tagColors[normalizeTagKey(tag)]);
    const style = color ? ` style="--mkb-tag-color: ${escapeAttribute(color)};"` : '';
    return `${prefix}<span class="badge rounded-pill mkb-inline-tag"${style}>${escapeHtml(tag)}</span>`;
  });
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  return html.replace(/\n/g, '<br>');
}

function normalizeLinkKey(value) {
  return String(value)
    .split('#')[0]
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\.\//, '')
    .replace(/\.md$/i, '')
    .toLowerCase();
}

function trimBlankEnd(lines) {
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
}

function hashText(text) {
  let hash = 0;
  for (let index = 0; index < text.length; index++) {
    hash = (hash << 5) - hash + text.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeAttribute(value) {
  return escapeHtml(value).replace(/`/g, '&#096;');
}

function showError(message) {
  app.innerHTML = `<section class="mkb-error"><h1>Markdown Kanban</h1><p>${escapeHtml(message)}</p><button type="button" class="btn btn-sm btn-secondary" data-action="reload">Refresh</button></section>`;
  bindEvents();
}
