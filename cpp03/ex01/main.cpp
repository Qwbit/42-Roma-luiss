/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   main.cpp                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@42student.roma.it>      #+#  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024-07-26 03:15:29 by dbaldoni          #+#    #+#             */
/*   Updated: 2024-07-26 03:15:29 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include <iostream>
#include "Fixed.hpp"

int main(void) {
    Fixed defaultFixed;
    Fixed const intFixed(10);
    Fixed const floatFixed(42.42f);
    Fixed const copyFixed(intFixed);
    defaultFixed = Fixed(1234.4321f);

    std::cout << "defaultFixed is " << defaultFixed << std::endl;
    std::cout << "intFixed is " << intFixed << std::endl;
    std::cout << "floatFixed is " << floatFixed << std::endl;
    std::cout << "copyFixed is " << copyFixed << std::endl;
    std::cout << "defaultFixed is " << defaultFixed.toInt() << " as integer" << std::endl;
    std::cout << "intFixed is " << intFixed.toInt() << " as integer" << std::endl;
    std::cout << "floatFixed is " << floatFixed.toInt() << " as integer" << std::endl;
    std::cout << "copyFixed is " << copyFixed.toInt() << " as integer" << std::endl;

    return 0;
}

