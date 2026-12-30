let uuid = 0
const toast = {}

module.exports = {
    Image: 'Image',
    useToast: () => toast,
    v4: () => `uuid-${++uuid}`
}
