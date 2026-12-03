import { Pressable, Text, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import type { ImageStatus } from '../../hooks/useImageToText';

interface Props {
    status: ImageStatus;
    style: StyleProp<ViewStyle>;
    textStyle: StyleProp<TextStyle>;
    onPress: () => void;
}

const ImageToTextButton = ({ status, style, textStyle, onPress }: Props) => {
    const scanning = status === 'scanning';
    return (
        <Pressable style={style} onPress={onPress} disabled={scanning}>
            <Text style={textStyle}>{scanning ? 'Reading image…' : 'Scan Image or Screenshot'}</Text>
        </Pressable>
    );
};

export default ImageToTextButton;
