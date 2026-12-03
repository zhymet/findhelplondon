import { Modal, View } from 'react-native';

// Same modal as the original project, with a dimmed backdrop so the
// prompt stands out from the screen behind it.
export default (props) => {
    return (
        <Modal visible={props.visible}
            onRequestClose={props.onRequestClose}
            transparent={true}
            animationType='fade'>
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.45)' }}>
                {props.content}
            </View>
        </Modal>
    );
}
