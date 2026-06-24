const vscode = acquireVsCodeApi();
const app = document.getElementById('app');

const state = {
  fileName: 'board.md',
  text: '',
  board: null,
  planMetadata: {},
  cardFooterMetadataKeys: [],
  collapsedSprints: new Set(),
  openSprintMenu: null,
  drag: null,
  editingCard: null,
  editingList: null,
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

// Bundled SVG paths keep the webview dependency-free while matching VS Code product icon naming where practical.
const icons = {
  'chevron-down':
    '<path d="M3.14598 5.85423L7.64598 10.3542C7.84098 10.5492 8.15798 10.5492 8.35298 10.3542L12.853 5.85423C13.048 5.65923 13.048 5.34223 12.853 5.14723C12.658 4.95223 12.341 4.95223 12.146 5.14723L7.99998 9.29323L3.85398 5.14723C3.65898 4.95223 3.34198 4.95223 3.14698 5.14723C2.95198 5.34223 2.95098 5.65923 3.14598 5.85423Z"/>',
  'chevron-right':
    '<path d="M6.14601 3.14579C5.95101 3.34079 5.95101 3.65779 6.14601 3.85279L10.292 7.99879L6.14601 12.1448C5.95101 12.3398 5.95101 12.6568 6.14601 12.8518C6.34101 13.0468 6.65801 13.0468 6.85301 12.8518L11.353 8.35179C11.548 8.15679 11.548 7.83979 11.353 7.64478L6.85301 3.14479C6.65801 2.94979 6.34101 2.95079 6.14601 3.14579Z"/>',
  add:
    '<path d="M8 1.5C8 1.22386 7.77614 1 7.5 1C7.22386 1 7 1.22386 7 1.5V7H1.5C1.22386 7 1 7.22386 1 7.5C1 7.77614 1.22386 8 1.5 8H7V13.5C7 13.7761 7.22386 14 7.5 14C7.77614 14 8 13.7761 8 13.5V8H13.5C13.7761 8 14 7.77614 14 7.5C14 7.22386 13.7761 7 13.5 7H8V1.5Z"/>',
  'more-horizontal':
    '<path d="M3 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3m5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3m5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3"/>',
  trash:
    '<path d="M14 2H10C10 0.897 9.103 0 8 0C6.897 0 6 0.897 6 2H2C1.724 2 1.5 2.224 1.5 2.5C1.5 2.776 1.724 3 2 3H2.54L3.349 12.708C3.456 13.994 4.55 15 5.84 15H10.159C11.449 15 12.543 13.993 12.65 12.708L13.459 3H13.999C14.275 3 14.499 2.776 14.499 2.5C14.499 2.224 14.275 2 13.999 2H14ZM8 1C8.551 1 9 1.449 9 2H7C7 1.449 7.449 1 8 1ZM11.655 12.625C11.591 13.396 10.934 14 10.16 14H5.841C5.067 14 4.41 13.396 4.346 12.625L3.544 3H12.458L11.656 12.625H11.655ZM7 5.5V11.5C7 11.776 6.776 12 6.5 12C6.224 12 6 11.776 6 11.5V5.5C6 5.224 6.224 5 6.5 5C6.776 5 7 5.224 7 5.5ZM10 5.5V11.5C10 11.776 9.776 12 9.5 12C9.224 12 9 11.776 9 11.5V5.5C9 5.224 9.224 5 9.5 5C9.776 5 10 5.224 10 5.5Z"/>',
  project:
    '<path d="M4 0.999512C2.34315 0.999512 1 2.34266 1 3.99951V11.9995C1 13.6564 2.34315 14.9995 4 14.9995H12C13.6569 14.9995 15 13.6564 15 11.9995V3.99951C15 2.34266 13.6569 0.999512 12 0.999512H4ZM2 3.99951C2 2.89494 2.89543 1.99951 4 1.99951H12C13.1046 1.99951 14 2.89494 14 3.99951H2ZM2 4.99951H14V11.9995C14 13.1041 13.1046 13.9995 12 13.9995H4C2.89543 13.9995 2 13.1041 2 11.9995V4.99951Z"/>',
  'rocket':
    '<path d="M8.36379 5.34606C8.9975 4.71235 10.024 4.71748 10.6566 5.35004C11.2891 5.9826 11.2943 7.00912 10.6606 7.64282C10.0268 8.27653 9.00033 8.27141 8.36777 7.63885C7.73521 7.00629 7.73008 5.97977 8.36379 5.34606ZM9.94947 6.05714C9.70408 5.81176 9.31074 5.81332 9.0709 6.05317C8.83105 6.29301 8.82949 6.68635 9.07487 6.93174C9.32026 7.17712 9.7136 7.17556 9.95345 6.93572C10.1933 6.69588 10.1949 6.30253 9.94947 6.05714ZM13.7779 3.50068C13.587 2.89444 13.1121 2.4196 12.5059 2.22871C10.7853 1.68697 8.90627 2.14716 7.63077 3.42266L7.00196 4.05147C6.13441 3.67814 5.08977 3.84574 4.38122 4.55429L3.59574 5.33977C3.40048 5.53503 3.40048 5.85161 3.59574 6.04687L4.44566 6.89679C4.31513 7.39537 4.44523 7.94804 4.83597 8.33878L5.00279 8.5056L4.23036 8.96744C4.0981 9.04652 4.00969 9.18217 3.99074 9.33511C3.9718 9.48804 4.02443 9.64117 4.13339 9.75013L6.25641 11.8731C6.36535 11.9821 6.51843 12.0347 6.67133 12.0158C6.82423 11.9969 6.95987 11.9086 7.03899 11.7764L7.50124 11.004L7.66778 11.1706C8.05848 11.5613 8.61108 11.6914 9.10962 11.5609L9.95968 12.411C10.1549 12.6063 10.4715 12.6063 10.6668 12.411L11.4523 11.6255C12.1608 10.917 12.3284 9.87225 11.955 9.00467L12.5839 8.3758C13.8594 7.1003 14.3196 5.22124 13.7779 3.50068ZM12.2056 3.18255C12.5003 3.27536 12.7312 3.50624 12.824 3.80101C13.2538 5.16601 12.8887 6.65677 11.8768 7.6687L9.082 10.4635C8.88674 10.6588 8.57015 10.6588 8.37489 10.4635L5.54307 7.63168C5.34781 7.43641 5.34781 7.11983 5.54307 6.92457L8.33787 4.12977C9.34979 3.11785 10.8406 2.75275 12.2056 3.18255ZM11.1424 9.81729C11.1789 10.2108 11.0465 10.6171 10.7452 10.9184L10.3132 11.3503L9.9613 10.9984L11.1424 9.81729ZM5.08833 5.26139C5.38961 4.96012 5.7958 4.82769 6.18931 4.86412L5.00826 6.04517L4.6564 5.69332L5.08833 5.26139ZM6.77217 10.275L6.51018 10.7127L5.29404 9.49657L5.73194 9.23475L6.77217 10.275ZM4.84893 11.8648C5.04419 11.6696 5.04419 11.353 4.84893 11.1577C4.65367 10.9625 4.33708 10.9625 4.14182 11.1577L2.82158 12.478C2.62632 12.6732 2.62632 12.9898 2.82158 13.1851C3.01684 13.3803 3.33342 13.3803 3.52869 13.1851L4.84893 11.8648ZM3.78728 10.0963C3.98255 10.2916 3.98255 10.6082 3.78728 10.8034L3.25785 11.3329C3.06259 11.5281 2.74601 11.5281 2.55074 11.3329C2.35548 11.1376 2.35548 10.821 2.55074 10.6257L3.08018 10.0963C3.27544 9.90105 3.59202 9.90105 3.78728 10.0963ZM5.91033 12.9263C6.10559 12.7311 6.10559 12.4145 5.91033 12.2192C5.71507 12.024 5.39849 12.024 5.20322 12.2192L4.67379 12.7487C4.47853 12.9439 4.47853 13.2605 4.67379 13.4558C4.86905 13.651 5.18563 13.651 5.3809 13.4558L5.91033 12.9263Z"/>',
  'book':
    '<path d="M2.5 2C1.67157 2 1 2.67157 1 3.5V12.5C1 13.3284 1.67157 14 2.5 14H6C6.8178 14 7.54389 13.6073 8 13.0002C8.45612 13.6073 9.1822 14 10 14H13.5C14.3284 14 15 13.3284 15 12.5V3.5C15 2.67157 14.3284 2 13.5 2H10C9.1822 2 8.45612 2.39267 8 2.99976C7.54389 2.39267 6.8178 2 6 2H2.5ZM7.5 4.5V11.5C7.5 12.3284 6.82843 13 6 13H2.5C2.22386 13 2 12.7761 2 12.5V3.5C2 3.22386 2.22386 3 2.5 3H6C6.82843 3 7.5 3.67157 7.5 4.5ZM8.5 11.5V4.5C8.5 3.67157 9.17157 3 10 3H13.5C13.7761 3 14 3.22386 14 3.5V12.5C14 12.7761 13.7761 13 13.5 13H10C9.17157 13 8.5 12.3284 8.5 11.5Z"/>',
  'bug':
    '<path d="M14.5 8H13V6C13 5.63 12.898 5.283 12.722 4.985L13.853 3.854C14.048 3.659 14.048 3.342 13.853 3.147C13.658 2.952 13.341 2.952 13.146 3.147L12.015 4.278C11.717 4.102 11.37 4 11 4C11 2.346 9.654 1 8 1C6.346 1 5 2.346 5 4C4.63 4 4.283 4.102 3.985 4.278L2.854 3.147C2.659 2.952 2.342 2.952 2.147 3.147C1.952 3.342 1.952 3.659 2.147 3.854L3.278 4.985C3.102 5.283 3 5.63 3 6V8H1.5C1.224 8 1 8.224 1 8.5C1 8.776 1.224 9 1.5 9H3C3 10.199 3.424 11.3 4.13 12.163L2.396 13.897C2.201 14.092 2.201 14.409 2.396 14.604C2.494 14.702 2.622 14.75 2.75 14.75C2.878 14.75 3.006 14.701 3.104 14.604L4.838 12.87C5.7 13.576 6.802 14 8.001 14C9.2 14 10.301 13.576 11.164 12.87L12.898 14.604C12.996 14.702 13.124 14.75 13.252 14.75C13.38 14.75 13.508 14.701 13.606 14.604C13.801 14.409 13.801 14.092 13.606 13.897L11.872 12.163C12.578 11.301 13.002 10.199 13.002 9H14.502C14.778 9 15.002 8.776 15.002 8.5C15.002 8.224 14.778 8 14.502 8H14.5ZM8 2C9.103 2 10 2.897 10 4H6C6 2.897 6.897 2 8 2ZM12 9C12 11.206 10.206 13 8 13C5.794 13 4 11.206 4 9V6C4 5.449 4.448 5 5 5H11C11.552 5 12 5.449 12 6V9Z"/>',
  'gear':
    '<path d="M7.99997 6C6.89497 6 5.99997 6.895 5.99997 8C5.99997 9.105 6.89497 10 7.99997 10C9.10497 10 9.99997 9.105 9.99997 8C9.99997 6.895 9.10497 6 7.99997 6ZM7.99997 9C7.44797 9 6.99997 8.552 6.99997 8C6.99997 7.448 7.44797 7 7.99997 7C8.55197 7 8.99997 7.448 8.99997 8C8.99997 8.552 8.55197 9 7.99997 9ZM14.565 9.715L13.279 8.628C13.245 8.599 13.213 8.567 13.184 8.533C12.888 8.186 12.931 7.667 13.279 7.372L14.565 6.285C14.693 6.177 14.742 6.003 14.691 5.844C14.386 4.903 13.882 4.04 13.219 3.308C13.139 3.22 13.027 3.172 12.912 3.172C12.865 3.172 12.818 3.18 12.773 3.196L11.186 3.761C11.144 3.776 11.1 3.788 11.056 3.796C11.006 3.805 10.956 3.81 10.907 3.81C10.515 3.81 10.167 3.532 10.094 3.134L9.79097 1.482C9.76097 1.318 9.63397 1.188 9.46997 1.153C8.98997 1.051 8.49897 1 8.00097 1C7.50297 1 7.01097 1.052 6.53097 1.153C6.36697 1.188 6.23997 1.318 6.20997 1.482L5.90797 3.134C5.89997 3.178 5.88797 3.221 5.87297 3.263C5.75197 3.6 5.43397 3.81 5.09397 3.81C5.00197 3.81 4.90797 3.794 4.81597 3.762L3.22897 3.197C3.18397 3.181 3.13597 3.173 3.08997 3.173C2.97497 3.173 2.86297 3.221 2.78297 3.309C2.11897 4.041 1.61597 4.904 1.30997 5.845C1.25797 6.004 1.30797 6.178 1.43597 6.286L2.72197 7.373C2.75597 7.402 2.78797 7.434 2.81697 7.468C3.11297 7.815 3.06997 8.334 2.72197 8.629L1.43597 9.716C1.30797 9.824 1.25897 9.998 1.30997 10.157C1.61497 11.098 2.11897 11.961 2.78297 12.693C2.86297 12.781 2.97497 12.829 3.08997 12.829C3.13697 12.829 3.18397 12.821 3.22897 12.805L4.81597 12.24C4.85797 12.225 4.90197 12.213 4.94597 12.205C4.99597 12.196 5.04597 12.192 5.09497 12.192C5.48697 12.192 5.83497 12.47 5.90797 12.868L6.20997 14.52C6.23997 14.684 6.36697 14.814 6.53097 14.849C7.01097 14.951 7.50297 15.002 8.00097 15.002C8.49897 15.002 8.99097 14.95 9.46997 14.849C9.63397 14.814 9.76097 14.684 9.79097 14.52L10.094 12.868C10.102 12.824 10.114 12.781 10.129 12.739C10.25 12.402 10.568 12.192 10.908 12.192C11 12.192 11.094 12.208 11.186 12.24L12.772 12.805C12.818 12.821 12.865 12.829 12.911 12.829C13.026 12.829 13.138 12.781 13.218 12.693C13.882 11.961 14.385 11.098 14.69 10.157C14.742 9.998 14.692 9.824 14.564 9.716L14.565 9.715ZM12.728 11.726L11.521 11.296C11.323 11.226 11.117 11.19 10.908 11.19C10.139 11.19 9.44697 11.676 9.18797 12.399C9.15397 12.492 9.12897 12.588 9.11097 12.686L8.88097 13.937C8.59097 13.979 8.29597 14 8.00097 14C7.70597 14 7.41097 13.979 7.11997 13.936L6.89097 12.685C6.73197 11.818 5.97697 11.189 5.09497 11.189C4.98697 11.189 4.87697 11.199 4.76597 11.219C4.66897 11.237 4.57397 11.262 4.47997 11.295L3.27297 11.725C2.90497 11.264 2.61097 10.759 2.39397 10.214L3.36797 9.391C3.74097 9.076 3.96797 8.634 4.00797 8.148C4.04797 7.662 3.89497 7.19 3.57797 6.818C3.51397 6.743 3.44297 6.672 3.36797 6.608L2.39397 5.785C2.61097 5.24 2.90497 4.734 3.27297 4.274L4.47997 4.704C4.67797 4.774 4.88397 4.81 5.09397 4.81C5.86297 4.81 6.55497 4.324 6.81397 3.601C6.84797 3.507 6.87297 3.411 6.89097 3.314L7.11997 2.063C7.41097 2.021 7.70597 1.999 8.00097 1.999C8.29597 1.999 8.59097 2.02 8.88097 2.062L9.10997 3.313C9.26897 4.18 10.024 4.809 10.906 4.809C11.014 4.809 11.124 4.799 11.234 4.779C11.331 4.761 11.427 4.736 11.521 4.703L12.728 4.273C13.096 4.733 13.39 5.239 13.607 5.784L12.634 6.607C12.261 6.922 12.033 7.364 11.994 7.85C11.954 8.336 12.107 8.809 12.424 9.18C12.489 9.256 12.559 9.326 12.635 9.39L13.609 10.213C13.392 10.758 13.098 11.264 12.73 11.724L12.728 11.726Z"/>',
  'beaker':
    '<path d="M12 0.998993C12.276 0.998993 12.5 1.22299 12.5 1.49899C12.5 1.77499 12.276 1.99899 12 1.99899H11.004V6.68299C11.004 7.26299 11.148 7.83299 11.423 8.34299L13.819 12.789C14.358 13.788 13.634 15.001 12.499 15.001H3.50101C2.36501 15.001 1.64301 13.788 2.18101 12.789L4.57501 8.34499C4.85001 7.83499 4.99401 7.26399 4.99401 6.68499V1.99899H4.00001C3.72401 1.99899 3.50001 1.77499 3.50001 1.49899C3.50001 1.22299 3.72401 0.998993 4.00001 0.998993H12ZM5.99401 1.99899V6.68599C5.99401 7.43099 5.80901 8.16399 5.45601 8.81999L4.82101 9.99899H11.18L10.543 8.81699C10.19 8.16099 10.005 7.42799 10.005 6.68199V1.99899H5.99401ZM11.718 10.999H4.28201L3.06201 13.263C2.88201 13.597 3.12401 14 3.50201 14H12.499C12.877 14 13.119 13.596 12.939 13.263L11.718 10.999Z"/>',
  'tools':
    '<path d="M5.66901 0.999997C5.52101 0.945997 5.34701 0.968997 5.21401 1.062C5.08101 1.155 5.00201 1.308 5.00201 1.47V3.286C5.00201 3.561 4.77701 3.786 4.50201 3.786C4.22701 3.786 4.00201 3.561 4.00201 3.286V1.47C4.00201 1.308 3.92301 1.156 3.79001 1.062C3.65801 0.967997 3.48501 0.945997 3.33501 0.999997C1.93901 1.495 1.00201 2.816 1.00201 4.287C1.00201 5.646 1.79201 6.876 3.00201 7.449V13.5C3.00201 14.327 3.67501 15 4.50201 15C5.32901 15 6.00201 14.327 6.00201 13.5V7.449C7.21201 6.876 8.00201 5.646 8.00201 4.287C8.00201 2.816 7.06401 1.495 5.66901 0.999997ZM5.33601 6.644C5.13601 6.714 5.00201 6.904 5.00201 7.116V13.501C5.00201 13.776 4.77701 14.001 4.50201 14.001C4.22701 14.001 4.00201 13.776 4.00201 13.501V7.116C4.00201 6.904 3.86801 6.715 3.66801 6.644C2.67201 6.292 2.00201 5.345 2.00201 4.288C2.00201 3.496 2.38501 2.765 3.00201 2.301V3.288C3.00201 4.115 3.67501 4.788 4.50201 4.788C5.32901 4.788 6.00201 4.115 6.00201 3.288V2.301C6.61901 2.765 7.00201 3.496 7.00201 4.288C7.00201 5.346 6.33201 6.293 5.33601 6.644ZM13.5 8H13.002V4.118L13.449 3.223C13.509 3.105 13.518 2.967 13.476 2.841L12.976 1.341C12.908 1.137 12.716 0.998997 12.501 0.998997H10.501C10.286 0.998997 10.095 1.137 10.026 1.341L9.52601 2.841C9.48401 2.967 9.49401 3.105 9.55301 3.223L10 4.118V8H9.50001C9.22401 8 9.00001 8.224 9.00001 8.5V12.5C9.00001 13.879 10.121 15 11.5 15C12.879 15 14 13.879 14 12.5V8.5C14 8.224 13.776 8 13.5 8ZM10.862 2.001H12.141L12.461 2.963L12.054 3.777C12.02 3.846 12.001 3.923 12.001 4.001V8.001H11.001V4.001C11.001 3.924 10.983 3.847 10.949 3.777L10.542 2.963L10.862 2.001ZM13.002 12.5C13.002 13.327 12.329 14 11.502 14C10.675 14 10.002 13.327 10.002 12.5V9H13.002V12.5Z"/>',
  'paintcan':
    '<path d="M7.49998 1C7.77613 1 7.99998 1.22386 7.99998 1.5V2.42763C8.15702 2.4998 8.30415 2.60053 8.43355 2.72983L12.1458 6.43921C12.7319 7.02493 12.7321 7.97499 12.1462 8.56093L7.0781 13.629C6.48218 14.2249 5.51243 14.2131 4.93123 13.6028L1.31095 9.80152C0.749447 9.21194 0.760786 8.28209 1.3365 7.70638L6.31263 2.73023C6.50977 2.53309 6.74814 2.4023 6.99998 2.33785V1.5C6.99998 1.22386 7.22384 1 7.49998 1ZM6.99998 4.5V3.4571L2.45709 8H11.2929L11.4391 7.85383C11.6344 7.65851 11.6343 7.34182 11.4389 7.14658L7.99998 3.71027V4.5C7.99998 4.77614 7.77613 5 7.49998 5C7.22384 5 6.99998 4.77614 6.99998 4.5ZM1.95461 9C1.97565 9.03992 2.00247 9.07761 2.03509 9.11187L5.65537 12.9132C5.8491 13.1166 6.17235 13.1205 6.37099 12.9219L10.2929 9H1.95461ZM12.9211 10.222C12.6981 9.96719 12.3018 9.96719 12.0789 10.222L10.9285 11.5367C9.74705 12.8869 10.7059 15 12.5 15C14.2941 15 15.2529 12.8869 14.0715 11.5367L12.9211 10.222ZM11.681 12.1952L12.5 11.2593L13.3189 12.1952C13.9346 12.8989 13.4349 14 12.5 14C11.5651 14 11.0654 12.8989 11.681 12.1952Z"/>',
  'package':
    '<path d="M6 8.63998C5.934 8.63998 5.867 8.62698 5.803 8.59898L3.303 7.52898C3.049 7.42098 2.931 7.12698 3.04 6.87298C3.149 6.61998 3.444 6.50098 3.696 6.60998L6.196 7.67998C6.45 7.78798 6.568 8.08198 6.459 8.33598C6.378 8.52498 6.193 8.63898 6 8.63898V8.63998Z"/><path d="M4.80397 10.17C4.86797 10.197 4.93397 10.21 4.99997 10.21C5.19397 10.21 5.37897 10.096 5.45997 9.90599C5.56797 9.65199 5.44997 9.35799 5.19597 9.24999L3.69597 8.60999C3.44397 8.50199 3.14797 8.61999 3.03997 8.87399C2.93197 9.12799 3.04997 9.42199 3.30397 9.52999L4.80397 10.17Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M14.039 3.28598L9.077 1.37798C8.384 1.11098 7.616 1.11098 6.923 1.37798L1.962 3.28598C1.383 3.50898 1 4.06498 1 4.68598V11.312C1 11.933 1.382 12.489 1.962 12.712L6.923 14.62C7.616 14.887 8.384 14.887 9.077 14.62L14.039 12.712C14.618 12.489 15 11.933 15 11.312V4.68598C15 4.06498 14.618 3.50898 14.039 3.28598ZM7.5 13.757C7.426 13.738 7.354 13.715 7.282 13.687L2.32 11.779C2.127 11.705 2 11.519 2 11.312V4.97098L7.5 7.32798V13.757ZM2.564 4.12598L7.282 2.31098C7.744 2.13298 8.256 2.13298 8.718 2.31098L13.436 4.12598L8 6.45598L2.564 4.12598ZM14 11.313C14 11.52 13.873 11.705 13.68 11.78L8.718 13.688C8.646 13.716 8.574 13.739 8.5 13.758V7.32998L14 4.97298V11.313Z"/>',
  'tag':
    '<path d="M11 6C10.4477 6 10 5.55228 10 5C10 4.44772 10.4477 4 11 4C11.5523 4 12 4.44772 12 5C12 5.55228 11.5523 6 11 6ZM2.58722 10.1357C1.80426 9.3566 1.80426 8.0934 2.58722 7.31428L7.32688 2.59785C7.70082 2.22574 8.20735 2.01572 8.73617 2.01353L11.9867 2.00002C13.1029 1.99538 14.008 2.89877 13.9999 4.00947L13.9755 7.3725C13.9717 7.89662 13.7608 8.3982 13.3884 8.76882L8.71865 13.4157C7.93569 14.1948 6.66627 14.1948 5.88331 13.4157L2.58722 10.1357ZM3.29605 8.01964C2.90458 8.4092 2.90458 9.0408 3.29606 9.43036L6.59214 12.7103C6.98362 13.0999 7.61834 13.0999 8.00982 12.7103L12.6795 8.06346C12.8658 7.87815 12.9712 7.62736 12.9731 7.3653L12.9975 4.00227C13.0016 3.44692 12.549 2.99522 11.9909 2.99754L8.74036 3.01105C8.47595 3.01215 8.22268 3.11716 8.03571 3.30321L3.29605 8.01964Z"/>',
  'calendar':
    '<path d="M12 1H4C2.343 1 1 2.343 1 4V12C1 13.657 2.343 15 4 15H12C13.657 15 15 13.657 15 12V4C15 2.343 13.657 1 12 1ZM14 12C14 13.105 13.105 14 12 14H4C2.895 14 2 13.105 2 12V5H14V12ZM2 4C2 2.895 2.895 2 4 2H12C13.105 2 14 2.895 14 4H2ZM4 11C4 10.448 4.448 10 5 10C5.552 10 6 10.448 6 11C6 11.552 5.552 12 5 12C4.448 12 4 11.552 4 11ZM7 11C7 10.448 7.448 10 8 10C8.552 10 9 10.448 9 11C9 11.552 8.552 12 8 12C7.448 12 7 11.552 7 11ZM4 8C4 7.448 4.448 7 5 7C5.552 7 6 7.448 6 8C6 8.552 5.552 9 5 9C4.448 9 4 8.552 4 8ZM7 8C7 7.448 7.448 7 8 7C8.552 7 9 7.448 9 8C9 8.552 8.552 9 8 9C7.448 9 7 8.552 7 8ZM10 8C10 7.448 10.448 7 11 7C11.552 7 12 7.448 12 8C12 8.552 11.552 9 11 9C10.448 9 10 8.552 10 8Z"/>',
  'milestone':
    '<path d="M13.854 6.146L12.147 4.439C11.864 4.156 11.487 4 11.086 4H9V3C9 1.897 8.103 1 7 1C5.897 1 5 1.897 5 3V4H3.5C2.673 4 2 4.673 2 5.5V7.5C2 8.327 2.673 9 3.5 9H5V14C5 14.551 5.449 15 6 15H8C8.551 15 9 14.551 9 14V9H11.086C11.486 9 11.863 8.844 12.147 8.561L13.854 6.854C14.049 6.659 14.049 6.341 13.854 6.146ZM6 3C6 2.449 6.449 2 7 2C7.551 2 8 2.449 8 3V4H6V3ZM8 14H6V9H8V14ZM11.439 7.854C11.346 7.947 11.217 8 11.085 8H3.5C3.224 8 3 7.776 3 7.5V5.5C3 5.224 3.224 5 3.5 5H11.086C11.217 5 11.346 5.053 11.44 5.146L12.794 6.5L11.439 7.854Z"/>',
  'git-branch':
    '<path d="M14 5.5C14 4.121 12.879 3 11.5 3C10.121 3 9 4.121 9 5.5C9 6.682 9.826 7.669 10.93 7.928C10.744 8.546 10.177 9 9.5 9H6.5C5.935 9 5.419 9.195 5 9.512V4.949C6.14 4.717 7 3.707 7 2.5C7 1.121 5.879 0 4.5 0C3.121 0 2 1.121 2 2.5C2 3.708 2.86 4.717 4 4.949V11.05C2.86 11.282 2 12.292 2 13.499C2 14.878 3.121 15.999 4.5 15.999C5.879 15.999 7 14.878 7 13.499C7 12.317 6.174 11.33 5.07 11.071C5.256 10.453 5.823 9.999 6.5 9.999H9.5C10.723 9.999 11.74 9.115 11.954 7.953C13.116 7.738 14 6.723 14 5.5ZM3 2.5C3 1.673 3.673 1 4.5 1C5.327 1 6 1.673 6 2.5C6 3.327 5.327 4 4.5 4C3.673 4 3 3.327 3 2.5ZM6 13.5C6 14.327 5.327 15 4.5 15C3.673 15 3 14.327 3 13.5C3 12.673 3.673 12 4.5 12C5.327 12 6 12.673 6 13.5ZM11.5 7C10.673 7 10 6.327 10 5.5C10 4.673 10.673 4 11.5 4C12.327 4 13 4.673 13 5.5C13 6.327 12.327 7 11.5 7Z"/>',
  'repo':
    '<path d="M12.5 12C12.776 12 13 11.776 13 11.5V3C13 1.895 12.105 1 11 1H5C3.895 1 3 1.895 3 3V13C3 14.105 3.895 15 5 15V15.5C5 15.702 5.122 15.885 5.309 15.962C5.495 16.039 5.711 15.997 5.854 15.854L6.5 15.208L7.146 15.854C7.242 15.95 7.37 16 7.5 16C7.564 16 7.63 15.987 7.691 15.962C7.878 15.885 8 15.702 8 15.5V15H12.5C12.776 15 13 14.776 13 14.5C13 14.224 12.776 14 12.5 14H8V13.5C8 13.224 7.776 13 7.5 13H5.5C5.224 13 5 13.224 5 13.5V14C4.448 14 4 13.552 4 13V12H12.5ZM4 3C4 2.448 4.448 2 5 2H11C11.552 2 12 2.448 12 3V11H4V3Z"/>',
  'archive':
    '<path d="M6.5 8C6.22386 8 6 8.22386 6 8.5C6 8.77614 6.22386 9 6.5 9H9.5C9.77614 9 10 8.77614 10 8.5C10 8.22386 9.77614 8 9.5 8H6.5ZM1 3.5C1 2.67157 1.67157 2 2.5 2H13.5C14.3284 2 15 2.67157 15 3.5V4.5C15 5.15311 14.5826 5.70873 14 5.91465V11.5C14 12.8807 12.8807 14 11.5 14H4.5C3.11929 14 2 12.8807 2 11.5V5.91465C1.4174 5.70873 1 5.15311 1 4.5V3.5ZM2.5 3C2.22386 3 2 3.22386 2 3.5V4.5C2 4.77614 2.22386 5 2.5 5H13.5C13.7761 5 14 4.77614 14 4.5V3.5C14 3.22386 13.7761 3 13.5 3H2.5ZM3 6V11.5C3 12.3284 3.67157 13 4.5 13H11.5C12.3284 13 13 12.3284 13 11.5V6H3Z"/>',
  'inbox':
    '<path d="M3.5 1C2.11929 1 1 2.11929 1 3.5V12.5C1 13.8807 2.11929 15 3.5 15H12.5C13.8807 15 15 13.8807 15 12.5V3.5C15 2.11929 13.8807 1 12.5 1H3.5ZM14 8H10.5L10.4101 8.00806C10.1769 8.05039 10 8.25454 10 8.5C10 8.55217 9.99216 8.66189 9.96774 8.80843C9.92659 9.05536 9.85276 9.30145 9.74029 9.52639C9.43156 10.1439 8.89734 10.5 8 10.5C7.10266 10.5 6.56844 10.1439 6.25971 9.52639C6.14724 9.30145 6.07341 9.05536 6.03226 8.80843C6.00784 8.66189 6 8.55217 6 8.5C6 8.22386 5.77614 8 5.5 8H2V3.5C2 2.67157 2.67157 2 3.5 2H12.5C13.3284 2 14 2.67157 14 3.5V8ZM2 9H5.044L5.0794 9.17401C5.1363 9.42568 5.22762 9.69828 5.36529 9.97361C5.83781 10.9186 6.70984 11.5 8 11.5C9.29016 11.5 10.1622 10.9186 10.6347 9.97361L10.7295 9.76791C10.8159 9.56329 10.8779 9.36276 10.9206 9.17401L10.955 9H14V12.5C14 13.3284 13.3284 14 12.5 14H3.5C2.67157 14 2 13.3284 2 12.5V9Z"/>',
  'flame':
    '<path d="M8.1694 2.38161C8.44582 2.23863 8.72367 2.14217 8.96199 2.08199C8.98644 2.62292 9.15365 3.15614 9.38208 3.66553C9.7057 4.38719 10.1817 5.12315 10.6465 5.83569C10.6644 5.86313 10.6823 5.89054 10.7002 5.91792C11.1553 6.61534 11.5997 7.2963 11.9379 7.97958C12.2887 8.68856 12.5034 9.35877 12.5034 10C12.5034 11.1529 12.1584 12.1473 11.5114 12.8484C10.8704 13.5429 9.88689 14 8.50338 14C7.10629 14 6.13556 13.5958 5.45709 12.9749C4.77045 12.3465 4.33513 11.4518 4.09927 10.3914C3.87708 9.39256 4.07301 8.49755 4.33374 7.84072C4.37616 7.73386 4.42008 7.63386 4.46386 7.54138L4.58938 7.79243C4.97001 8.55369 5.89571 8.86226 6.65697 8.48162C7.50314 8.05854 7.73725 7.02244 7.37909 6.24601C7.00688 5.43912 6.71741 4.43545 6.97653 3.65811C7.17125 3.07394 7.63415 2.65846 8.1694 2.38161ZM4.11056 6.18914L4.10959 6.19037L4.10785 6.19258L4.1029 6.19894L4.08731 6.21936C4.07451 6.23635 4.057 6.26009 4.03559 6.29026C3.99281 6.35055 3.93432 6.43679 3.86679 6.54649C3.732 6.76546 3.55959 7.08054 3.40429 7.47178C3.0944 8.25245 2.84483 9.35744 3.12312 10.6086C3.38774 11.7982 3.89791 12.9035 4.78195 13.7126C5.67415 14.5292 6.89927 15 8.50338 15C10.1211 15 11.3875 14.4571 12.2463 13.5266C13.0989 12.6027 13.5034 11.3471 13.5034 10C13.5034 9.14123 13.2179 8.31144 12.8341 7.53604C12.4688 6.7979 11.9948 6.07168 11.5492 5.38919C11.5274 5.35579 11.5057 5.32249 11.484 5.2893C11.0111 4.56435 10.5805 3.89406 10.2945 3.25635C10.0087 2.61894 9.89683 2.07627 9.99247 1.59806C10.0219 1.45117 9.98382 1.29885 9.88885 1.18301C9.79389 1.06716 9.65198 1 9.50218 1C9.08022 1 8.377 1.14838 7.70997 1.49339C7.03689 1.84154 6.33312 2.42606 6.02784 3.34189C5.63773 4.51222 6.08683 5.83198 6.47104 6.66488C6.64207 7.03564 6.49357 7.44529 6.20976 7.5872C5.94247 7.72084 5.61745 7.6125 5.48381 7.34521L4.9494 6.27639C4.87302 6.12365 4.72397 6.02044 4.55412 6.0027C4.38427 5.98497 4.21685 6.05547 4.11056 6.18914Z"/>',
  'lightbulb':
    '<path fill-rule="evenodd" clip-rule="evenodd" d="M12.156 4.70198C11.93 4.16898 11.598 3.68698 11.182 3.28498C10.33 2.45798 9.188 1.99698 8 1.99998C7.411 1.99598 6.828 2.10998 6.284 2.33498C5.74 2.55998 5.247 2.89198 4.833 3.30998C3.995 4.17998 3.518 5.33598 3.5 6.54398V6.58198C3.625 7.91098 4.245 9.14398 5.237 10.037L5.466 11L5.937 12.978L5.945 13C6.043 13.289 6.23 13.54 6.479 13.717C6.736 13.901 7.045 14 7.362 14H8.766C9.075 13.974 9.368 13.854 9.606 13.655C9.845 13.456 10.014 13.185 10.087 12.882L10.581 11L10.887 9.83198C11.38 9.40098 11.778 8.87198 12.055 8.27898C12.333 7.68598 12.484 7.04198 12.5 6.38698C12.5 5.80798 12.383 5.23498 12.156 4.70198ZM9.118 12.628V12.641C9.096 12.735 9.043 12.82 8.968 12.881C8.893 12.947 8.799 12.988 8.7 13H7.361C7.253 12.999 7.148 12.964 7.061 12.9C6.989 12.85 6.933 12.781 6.9 12.7L6.733 12H9.282L9.118 12.628ZM11.104 7.94098C10.862 8.42498 10.52 8.85098 10.1 9.19198L9.992 9.29198L9.543 11H6.494L6.145 9.53598L6.045 9.43598C5.185 8.70598 4.633 7.67698 4.5 6.55598C4.514 5.60698 4.887 4.69898 5.543 4.01298C5.864 3.68798 6.247 3.43198 6.669 3.25798C7.091 3.08398 7.544 2.99598 8 2.99998C8.927 2.99598 9.82 3.35398 10.486 3.99998C10.807 4.30898 11.062 4.67998 11.236 5.08998C11.41 5.49998 11.5 5.94098 11.5 6.38698C11.48 6.92698 11.345 7.45698 11.104 7.94098Z"/>',
  'graph':
    '<path fill-rule="evenodd" clip-rule="evenodd" d="M12.25 15L13.75 15C14.439 15 15 14.439 15 13.75L15 2.25C15 1.561 14.439 1 13.75 1L12.25 1C11.561 1 11 1.561 11 2.25L11 13.75C11 14.439 11.561 15 12.25 15ZM12 2.25C12 2.112 12.112 2 12.25 2L13.75 2C13.888 2 14 2.112 14 2.25L14 13.75C14 13.888 13.888 14 13.75 14L12.25 14C12.112 14 12 13.888 12 13.75L12 2.25Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M8.75 15L7.25 15C6.561 15 6 14.439 6 13.75L6 6.25C6 5.561 6.561 5 7.25 5L8.75 5C9.439 5 10 5.561 10 6.25L10 13.75C10 14.439 9.439 15 8.75 15ZM7.25 6C7.112 6 7 6.112 7 6.25L7 13.75C7 13.888 7.112 14 7.25 14L8.75 14C8.888 14 9 13.888 9 13.75L9 6.25C9 6.112 8.888 6 8.75 6L7.25 6Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M3.75 15L2.25 15C1.561 15 1 14.439 1 13.75L1 8.25C1 7.561 1.561 7 2.25 7L3.75 7C4.439 7 5 7.561 5 8.25L5 13.75C5 14.439 4.439 15 3.75 15ZM2.25 8C2.112 8 2 8.112 2 8.25L2 13.75C2 13.888 2.112 14 2.25 14L3.75 14C3.888 14 4 13.888 4 13.75L4 8.25C4 8.112 3.888 8 3.75 8L2.25 8Z"/>',
  'tasklist':
    '<path d="M4.85401 2.14649C5.04901 2.34149 5.04901 2.65849 4.85401 2.85349L2.85401 4.85349C2.65901 5.04849 2.34201 5.04849 2.14701 4.85349L1.14701 3.85349C0.952013 3.65849 0.952013 3.34149 1.14701 3.14649C1.34201 2.95149 1.65901 2.95149 1.85401 3.14649L2.50001 3.79249L4.14601 2.14649C4.34101 1.95149 4.65901 1.95149 4.85401 2.14649ZM14.5 4.00049H6.50001C6.22401 4.00049 6.00001 3.77649 6.00001 3.50049C6.00001 3.22449 6.22401 3.00049 6.50001 3.00049H14.5C14.776 3.00049 15 3.22449 15 3.50049C15 3.77649 14.776 4.00049 14.5 4.00049ZM4.85401 11.1465C5.04901 11.3415 5.04901 11.6585 4.85401 11.8535L2.85401 13.8535C2.65901 14.0485 2.34201 14.0485 2.14701 13.8535L1.14701 12.8535C0.952013 12.6585 0.952013 12.3415 1.14701 12.1465C1.34201 11.9515 1.65901 11.9515 1.85401 12.1465L2.50001 12.7925L4.14601 11.1465C4.34101 10.9515 4.65901 10.9515 4.85401 11.1465ZM14.5 13.0005H6.50001C6.22401 13.0005 6.00001 12.7765 6.00001 12.5005C6.00001 12.2245 6.22401 12.0005 6.50001 12.0005H14.5C14.776 12.0005 15 12.2245 15 12.5005C15 12.7765 14.776 13.0005 14.5 13.0005ZM4.85401 6.64649C5.04901 6.84149 5.04901 7.15849 4.85401 7.35349L2.85401 9.35349C2.65901 9.54849 2.34201 9.54849 2.14701 9.35349L1.14701 8.35349C0.952013 8.15849 0.952013 7.84149 1.14701 7.64649C1.34201 7.45149 1.65901 7.45149 1.85401 7.64649L2.50001 8.29249L4.14601 6.64649C4.34101 6.45149 4.65901 6.45149 4.85401 6.64649ZM14.5 8.50049H6.50001C6.22401 8.50049 6.00001 8.27649 6.00001 8.00049C6.00001 7.72449 6.22401 7.50049 6.50001 7.50049H14.5C14.776 7.50049 15 7.72449 15 8.00049C15 8.27649 14.776 8.50049 14.5 8.50049Z"/>',
};

window.addEventListener('message', (event) => {
  const message = event.data;

  if (message.type === 'load') {
    state.fileName = message.fileName || 'board.md';
    state.text = message.text || '';
    state.cardFooterMetadataKeys = Array.isArray(message.cardFooterMetadataKeys) ? message.cardFooterMetadataKeys : [];
    state.planMetadata = message.planMetadata || {};
    state.board = parseBoard(state.text);
    render();
  } else if (message.type === 'saved') {
    state.planMetadata = message.planMetadata || state.planMetadata;
    render(captureScrollSnapshot());
  } else if (message.type === 'error') {
    showError(message.message || 'Unknown error');
  }
});

function parseBoard(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const board = { frontmatterLines: [], sprints: [] };
  let cursor = 0;

  if (lines[0] === '---') {
    const end = lines.findIndex((line, index) => index > 0 && line === '---');
    if (end > 0) {
      board.frontmatterLines = lines.slice(0, end + 1);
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
  if (board.frontmatterLines.length) lines.push(...board.frontmatterLines, '');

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
    <section class="mkb-shell">
      <div class="mkb-board">${state.board.sprints.map(renderSprint).join('')}</div>
    </section>
  `;

  bindEvents();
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
        <button type="button" class="mkb-icon-button" data-action="toggle-sprint" aria-label="Toggle sprint">${icon(collapsed ? 'chevron-right' : 'chevron-down')}</button>
        <div class="mkb-sprint-title-wrap">
          <button type="button" class="mkb-sprint-title" data-action="toggle-sprint-menu" data-sprint-index="${sprintIndex}" aria-label="Edit sprint">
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
  const isOpen = state.openSprintMenu === sprint.id;
  const defaultSwatch = `<button type="button" class="mkb-sprint-color is-default ${!sprint.color ? 'is-selected' : ''}" data-action="select-sprint-color" data-sprint-index="${sprintIndex}" data-sprint-color="" aria-label="Default sprint color"></button>`;

  return `
    <div class="mkb-sprint-menu" ${isOpen ? '' : 'hidden'}>
      <div class="mkb-sprint-menu-section">
        <div class="mkb-sprint-menu-label">Title</div>
        <input class="mkb-sprint-title-input" data-sprint-title-input="${sprintIndex}" value="${escapeAttribute(sprint.title)}" aria-label="Sprint title">
      </div>
      <div class="mkb-sprint-menu-section">
        <div class="mkb-sprint-menu-label">Icon</div>
        <div class="mkb-sprint-icons" aria-label="Sprint icon">
          ${sprintIconOptions
            .map(
              (option) =>
                `<button type="button" class="mkb-sprint-icon-option ${sprint.icon === option ? 'is-selected' : ''}" data-action="select-sprint-icon" data-sprint-index="${sprintIndex}" data-sprint-icon="${escapeAttribute(option)}" aria-label="${escapeAttribute(option)} sprint icon">${icon(option)}</button>`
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
                `<button type="button" class="mkb-sprint-color ${sprint.color === option.id ? 'is-selected' : ''}" style="--mkb-swatch-color: ${escapeAttribute(option.value)};" data-action="select-sprint-color" data-sprint-index="${sprintIndex}" data-sprint-color="${escapeAttribute(option.id)}" aria-label="${escapeAttribute(option.id)} sprint color"></button>`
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

function renderList(list, sprintIndex, listIndex) {
  const listPath = `${sprintIndex}:${listIndex}`;
  const isEditing = state.editingList === listPath;

  return `
    <section class="mkb-list" data-list-path="${listPath}">
      <header class="mkb-list-header" draggable="${isEditing ? 'false' : 'true'}" data-drag-list="${listPath}">
        ${
          isEditing
            ? `<input class="mkb-list-title-input" data-list-title-input="${listPath}" value="${escapeAttribute(list.title)}" aria-label="List title">`
            : `<h2 data-edit-list-title="${listPath}" title="Double-click to rename list">${escapeHtml(list.title)}</h2>`
        }
        <button type="button" class="mkb-list-add-card" data-action="add-card" data-list-path="${listPath}" aria-label="Add card">${icon('add')}</button>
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
    <article class="mkb-card ${checked ? 'is-complete' : ''} ${isEditing ? 'is-editing' : ''}" draggable="${isEditing ? 'false' : 'true'}" data-card-path="${cardPath}">
      <div class="mkb-card-main">
        <button type="button" class="mkb-checkbox ${checked ? 'is-checked' : ''}" data-action="toggle-card" data-card-path="${cardPath}" aria-label="Toggle card"></button>
        ${isEditing ? renderCardTitleEditor(card, cardPath) : renderCardTitle(card, cardPath)}
        <div class="mkb-card-actions">
          <button type="button" class="mkb-card-menu" data-action="toggle-card-menu" data-card-path="${cardPath}" aria-label="Card actions" aria-haspopup="menu" aria-expanded="false">${icon('more-horizontal')}</button>
          <div class="mkb-card-menu-popover" role="menu" hidden>
            <button type="button" data-action="delete-card" data-card-path="${cardPath}" role="menuitem">${icon('trash', 'mkb-menu-icon')}<span>Delete card</span></button>
          </div>
        </div>
      </div>
      ${renderCardFooter(card, metadata)}
    </article>
  `;
}

function renderCardTitle(card, cardPath) {
  return `<div class="mkb-card-content" data-edit-card-title="${escapeAttribute(cardPath)}" title="Edit card text">${renderInlineMarkdown(card.title)}</div>`;
}

function renderCardTitleEditor(card, cardPath) {
  return `
    <div class="mkb-card-editor" data-card-editor="${escapeAttribute(cardPath)}">
      <div class="mkb-card-title-input" data-card-edit-input="${escapeAttribute(cardPath)}" data-placeholder="Card text" contenteditable="plaintext-only" role="textbox" aria-multiline="true" spellcheck="true">${escapeHtml(card.title)}</div>
    </div>
  `;
}

function renderCardFooter(card, metadata) {
  const renderedMetadata = renderMetadata(metadata);
  if (!card.planLink && !card.tags.length && !renderedMetadata) return '';
  return `<div class="mkb-card-footer">${renderTags(card.tags)}${renderPlanLink(card.planLink)}${renderedMetadata}</div>`;
}

function renderPlanLink(target) {
  if (!target) return '';
  return `<div class="mkb-card-plan"><a class="mkb-plan-link" href="#" data-open-link="${escapeAttribute(target)}">plan</a></div>`;
}

function renderTags(tags) {
  if (!tags.length) return '';
  return `<div class="mkb-tags">${tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join('')}</div>`;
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
  } else if (action === 'toggle-sprint-menu') {
    event.stopPropagation();
    closeCardMenus();
    toggleSprintMenu(Number(target.dataset.sprintIndex));
  } else if (action === 'select-sprint-color') {
    event.stopPropagation();
    commitSprintTitleInput(target.closest('.mkb-sprint-menu'));
    const sprint = state.board.sprints[Number(target.dataset.sprintIndex)];
    if (!sprint) return;
    sprint.color = target.dataset.sprintColor || '';
    saveAndRender();
  } else if (action === 'select-sprint-icon') {
    event.stopPropagation();
    commitSprintTitleInput(target.closest('.mkb-sprint-menu'));
    const sprint = state.board.sprints[Number(target.dataset.sprintIndex)];
    if (!sprint) return;
    const selectedIcon = target.dataset.sprintIcon || '';
    sprint.icon = sprint.icon === selectedIcon ? '' : selectedIcon;
    saveAndRender();
  } else if (action === 'toggle-card') {
    const card = getCard(target.dataset.cardPath);
    card.check = card.check === ' ' ? 'x' : ' ';
    saveAndRender();
  } else if (action === 'toggle-card-menu') {
    event.stopPropagation();
    toggleCardMenu(target);
  } else if (action === 'delete-card') {
    event.stopPropagation();
    const [sprintIndex, listIndex, cardIndex] = parsePath(target.dataset.cardPath);
    state.board.sprints[sprintIndex].lists[listIndex].cards.splice(cardIndex, 1);
    if (state.editingCard === target.dataset.cardPath) state.editingCard = null;
    closeCardMenus();
    saveAndRender();
  } else if (action === 'add-card') {
    event.stopPropagation();
    const [sprintIndex, listIndex] = parsePath(target.dataset.listPath);
    state.board.sprints[sprintIndex].lists[listIndex].cards.unshift(makeCard(' ', ['']));
    state.editingCard = `${sprintIndex}:${listIndex}:0`;
    closeCardMenus();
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
  closeCardMenus();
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
  closeCardMenus();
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

  const title = String(input.value || '').trim();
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
    input.select();
  });
}

function getCardTitleInputValue(input) {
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

function toggleCardMenu(button) {
  const actions = button.closest('.mkb-card-actions');
  const popover = actions?.querySelector('.mkb-card-menu-popover');
  if (!actions || !popover) return;

  const shouldOpen = popover.hidden;
  closeCardMenus(actions);
  popover.hidden = !shouldOpen;
  actions.classList.toggle('is-open', shouldOpen);
  actions.closest('.mkb-card')?.classList.toggle('has-open-menu', shouldOpen);
  button.setAttribute('aria-expanded', String(shouldOpen));
}

function closeCardMenus(exceptActions) {
  app.querySelectorAll('.mkb-card-actions.is-open').forEach((actions) => {
    if (actions === exceptActions) return;
    actions.classList.remove('is-open');
    actions.closest('.mkb-card')?.classList.remove('has-open-menu');
    actions.querySelector('.mkb-card-menu-popover')?.setAttribute('hidden', '');
    actions.querySelector('.mkb-card-menu')?.setAttribute('aria-expanded', 'false');
  });
}

function toggleSprintMenu(sprintIndex) {
  const sprint = state.board.sprints[sprintIndex];
  if (!sprint) return;
  state.openSprintMenu = state.openSprintMenu === sprint.id ? null : sprint.id;
  render(captureScrollSnapshot());
}

function closeSprintMenu() {
  if (!state.openSprintMenu) return;
  const menu = app.querySelector('.mkb-sprint-menu:not([hidden])');
  commitSprintTitleInput(menu, { renderAfter: false });
  state.openSprintMenu = null;
  render(captureScrollSnapshot());
}

function commitSprintTitleInput(menu, { renderAfter = true } = {}) {
  const input = menu?.querySelector('[data-sprint-title-input]');
  if (!input) return false;
  const sprint = state.board.sprints[Number(input.dataset.sprintTitleInput)];
  if (!sprint) return false;
  const title = String(input.value || '').trim();
  if (!title || title === sprint.title) return false;
  sprint.title = title;
  if (renderAfter) saveAndRender();
  else persistBoard();
  return true;
}

function handleSprintTitleInputKeyDown(event) {
  event.stopPropagation();
  if (event.key === 'Enter') {
    event.preventDefault();
    commitSprintTitleInput(event.currentTarget.closest('.mkb-sprint-menu'));
    state.openSprintMenu = null;
    render(captureScrollSnapshot());
  } else if (event.key === 'Escape') {
    event.preventDefault();
    state.openSprintMenu = null;
    render(captureScrollSnapshot());
  }
}

function handleAppClick(event) {
  if (commitCardTitleEditIfOutside(event.target, { renderAfter: true })) {
    return;
  }

  if (commitListTitleEditIfOutside(event.target, { renderAfter: true })) {
    return;
  }

  if (event.target instanceof Element && event.target.closest('.mkb-sprint-menu, .mkb-sprint-title')) return;
  closeSprintMenu();
  if (event.target instanceof Element && event.target.closest('.mkb-card-actions')) return;
  closeCardMenus();
}

function handleKeyDown(event) {
  if (event.key === 'Escape') {
    if (state.editingList) {
      state.editingList = null;
      render(captureScrollSnapshot());
    }
    closeSprintMenu();
    closeCardMenus();
  }
}

function handleDragStart(event) {
  const cardPath = event.currentTarget.dataset.cardPath;
  const listPath = event.currentTarget.dataset.dragList;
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

function persistBoard() {
  refreshIds(state.board);
  state.text = serializeBoard(state.board);
  window.clearTimeout(state.saveTimer);
  state.saveTimer = window.setTimeout(() => vscode.postMessage({ type: 'save', text: state.text }), 80);
}

function getCard(pathValue) {
  const [sprintIndex, listIndex, cardIndex] = parsePath(pathValue);
  return state.board.sprints[sprintIndex].lists[listIndex].cards[cardIndex];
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

function renderInlineMarkdown(markdown) {
  let html = escapeHtml(markdown);
  html = html.replace(/!?\[([^\]]*)\]\(([^)]+)\)/g, (_match, label, target) => {
    return `<a href="#" data-open-link="${escapeAttribute(target)}">${escapeHtml(label || target)}</a>`;
  });
  html = html.replace(/(^|\s)(#[A-Za-z0-9/_-]+)/g, (_match, prefix, tag) => `${prefix}<span class="mkb-inline-tag">${escapeHtml(tag)}</span>`);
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
  app.innerHTML = `<section class="mkb-error"><h1>Markdown Kanban</h1><p>${escapeHtml(message)}</p><button type="button" data-action="reload">Refresh</button></section>`;
  bindEvents();
}
