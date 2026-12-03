package ci.propreci.api.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import org.junit.jupiter.api.Test;

class GeoTest {
    @Test
    void distanceNulleEntreDeuxPointsIdentiques() {
        assertThat(Geo.distanceMetres(5.36, -3.98, 5.36, -3.98)).isZero();
    }

    @Test
    void unMilliemeDeDegreDeLatitudeVautEnviron111Metres() {
        assertThat(Geo.distanceMetres(5.3600, -3.98, 5.3610, -3.98)).isCloseTo(111.2, within(0.5));
    }
}
